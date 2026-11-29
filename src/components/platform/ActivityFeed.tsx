import { useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { FileText, Grid3x3, Heart, LayoutGrid, MessageCircle, Send } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  useAddActivityComment,
  usePlatformActivityDetail,
  useToggleActivityLike,
} from '../../hooks/usePlatformActivities';
import type { PlatformActivity } from '../../types';

interface ActivityFeedProps {
  activities: PlatformActivity[];
  isLoading: boolean;
  isError: boolean;
  /** 전체 활동 피드에서는 어느 플랫폼 글인지 칩으로 보여준다. 플랫폼 상세 탭에서는 숨긴다. */
  showPlatformTitle?: boolean;
}

function formatDate(iso: string) {
  try {
    return format(parseISO(iso), 'yyyy.MM.dd');
  } catch {
    return iso;
  }
}

/** 좋아요·댓글 작성은 백엔드 토큰이 있는 실제(카카오) 로그인에서만 가능하다. 목업 로그인은 조회만 한다. */
function useCanInteract() {
  const { currentUser } = useAuth();
  return currentUser?.authSource === 'kakao';
}

function CommentPanel({ activityId }: { activityId: number }) {
  const canInteract = useCanInteract();
  const { data, isLoading, isError } = usePlatformActivityDetail(activityId, true);
  const addComment = useAddActivityComment();
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    const content = draft.trim();
    if (!content || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await addComment(activityId, content);
      setDraft('');
    } catch {
      setError('댓글을 등록하지 못했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="border-t border-gray-50 px-4 py-3 space-y-3">
      {isLoading && <p className="text-xs text-gray-400">댓글을 불러오는 중...</p>}
      {isError && <p className="text-xs text-red-500">댓글을 불러오지 못했습니다.</p>}
      {data && data.comments.length === 0 && (
        <p className="text-xs text-gray-400">첫 댓글을 남겨보세요.</p>
      )}
      {data?.comments.map((c) => (
        <div key={c.commentId} className="flex gap-2">
          <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
            <span className="text-gray-500 text-xs font-semibold">{(c.writer ?? '?').charAt(0)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs">
              <span className="font-semibold text-gray-900 mr-1.5">{c.writer ?? '알 수 없음'}</span>
              <span className="text-gray-400">{formatDate(c.createdAt)}</span>
            </p>
            <p className="text-sm text-gray-700 break-words">{c.content}</p>
          </div>
        </div>
      ))}
      {canInteract ? (
        <div className="flex items-center gap-2">
          <input
            value={draft}
            maxLength={500}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) submit();
            }}
            placeholder="댓글을 입력하세요..."
            className="flex-1 bg-gray-50 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-100"
          />
          <button
            onClick={submit}
            disabled={!draft.trim() || submitting}
            aria-label="댓글 등록"
            className="p-2 rounded-xl text-blue-600 disabled:text-gray-300 transition"
          >
            <Send size={18} />
          </button>
        </div>
      ) : (
        <p className="text-xs text-gray-400">카카오 로그인 후 댓글을 남길 수 있어요.</p>
      )}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

function ActivityCard({ activity, showPlatformTitle }: { activity: PlatformActivity; showPlatformTitle: boolean }) {
  const canInteract = useCanInteract();
  const toggleLike = useToggleActivityLike();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [likeError, setLikeError] = useState('');
  const writer = activity.writer ?? '알 수 없음';

  const handleLike = async () => {
    if (!canInteract) return;
    setLikeError('');
    try {
      await toggleLike(activity.id, activity.likedByMe);
    } catch {
      setLikeError('좋아요를 처리하지 못했습니다.');
    }
  };

  return (
    <div id={`activity-${activity.id}`} className="bg-white rounded-2xl shadow-sm overflow-hidden scroll-mt-4">
      <div className="px-4 py-3">
        {showPlatformTitle && (
          <span className="inline-block text-[11px] text-blue-700 font-semibold bg-blue-100 px-2.5 py-1 rounded-full mb-2">
            {activity.platformTitle}
          </span>
        )}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
            <span className="text-blue-600 text-sm font-semibold">{writer.charAt(0)}</span>
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-900">{writer}</p>
            <p className="text-xs text-gray-400">{formatDate(activity.createdAt)}</p>
          </div>
        </div>
      </div>
      {activity.imageUrl && (
        <img src={activity.imageUrl} alt="" className="w-full aspect-square object-cover bg-gray-100" />
      )}
      {activity.content && (
        <div className="px-4 py-3">
          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{activity.content}</p>
        </div>
      )}
      <div className="flex items-center gap-4 px-4 pb-3">
        <button
          onClick={handleLike}
          disabled={!canInteract}
          aria-pressed={activity.likedByMe}
          title={canInteract ? undefined : '카카오 로그인 후 좋아요를 누를 수 있어요'}
          className={`flex items-center gap-1.5 transition ${
            activity.likedByMe ? 'text-red-500' : 'text-gray-400'
          } ${canInteract ? 'hover:text-red-500' : 'cursor-default'}`}
        >
          <Heart size={18} fill={activity.likedByMe ? 'currentColor' : 'none'} />
          <span className="text-xs font-medium">{activity.likeCount}</span>
        </button>
        <button
          onClick={() => setCommentsOpen((open) => !open)}
          aria-expanded={commentsOpen}
          className={`flex items-center gap-1.5 transition ${
            commentsOpen ? 'text-blue-500' : 'text-gray-400 hover:text-blue-500'
          }`}
        >
          <MessageCircle size={18} />
          <span className="text-xs font-medium">{activity.commentCount}</span>
        </button>
        {likeError && <span className="text-xs text-red-500">{likeError}</span>}
      </div>
      {commentsOpen && <CommentPanel activityId={activity.id} />}
    </div>
  );
}

/** 플랫폼 활동기록 피드: 3열 썸네일 그리드 ↔ 게시글 목록. 썸네일을 누르면 목록에서 해당 글로 이동한다. */
export function ActivityFeed({ activities, isLoading, isError, showPlatformTitle = false }: ActivityFeedProps) {
  const [view, setView] = useState<'grid' | 'detail'>('grid');
  const [focusId, setFocusId] = useState<number | null>(null);

  useEffect(() => {
    if (view === 'detail' && focusId !== null) {
      document.getElementById(`activity-${focusId}`)?.scrollIntoView({ block: 'start' });
    }
  }, [view, focusId]);

  if (isLoading) {
    return <p className="py-20 text-center text-sm text-gray-400">불러오는 중...</p>;
  }
  if (isError) {
    return <p className="py-20 text-center text-sm text-red-500">활동 기록을 불러오지 못했습니다.</p>;
  }
  if (activities.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center text-gray-300">
        <LayoutGrid size={44} strokeWidth={1} />
        <p className="mt-3 text-sm">아직 활동 기록이 없습니다</p>
      </div>
    );
  }

  if (view === 'grid') {
    return (
      <div className="grid grid-cols-3 gap-1">
        {activities.map((activity) => (
          <button
            key={activity.id}
            onClick={() => {
              setFocusId(activity.id);
              setView('detail');
            }}
            aria-label={`${activity.platformTitle} 활동 기록 보기`}
            className="aspect-square bg-linear-to-br from-blue-50 to-indigo-100 flex items-center justify-center overflow-hidden hover:opacity-80 transition"
          >
            {activity.imageUrl ? (
              <img src={activity.imageUrl} alt="" className="w-full h-full object-cover" />
            ) : activity.content ? (
              <span className="px-2 text-[11px] leading-snug text-blue-400 line-clamp-4">{activity.content}</span>
            ) : (
              <FileText size={32} strokeWidth={1} className="text-blue-200" />
            )}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <button
        onClick={() => setView('grid')}
        className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition"
      >
        <Grid3x3 size={16} />
        <span>그리드로 보기</span>
      </button>
      {activities.map((activity) => (
        <ActivityCard key={activity.id} activity={activity} showPlatformTitle={showPlatformTitle} />
      ))}
    </div>
  );
}
