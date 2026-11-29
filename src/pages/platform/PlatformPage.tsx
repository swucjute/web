import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../contexts/AuthContext';
import { usePlatform } from '../../contexts/PlatformContext';
import type { Platform } from '../../types';
import { platformStatusBadges } from '../../utils/platformStatus';
import { Plus, Users, LayoutGrid, ChevronRight, MapPin } from 'lucide-react';
import { ActivityFeed } from '../../components/platform/ActivityFeed';
import { usePlatformActivities } from '../../hooks/usePlatformActivities';

function PlatformCard({ platform, onPress }: { platform: Platform; onPress: () => void }) {
  const badges = platformStatusBadges(platform);

  return (
    <button
      onClick={onPress}
      className="w-full bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden active:scale-[0.98] transition-transform text-left"
    >
      <div
        className="relative w-full bg-linear-to-br from-blue-50 to-indigo-100 flex items-center justify-center"
        style={{ aspectRatio: '3/4', maxHeight: 220 }}
      >
        {platform.posterUrl ? (
          <img src={platform.posterUrl} alt="포스터" className="w-full h-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-blue-300">
            <LayoutGrid size={36} strokeWidth={1.2} />
            <span className="text-xs">포스터 없음</span>
          </div>
        )}
        <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
          {badges.map((badge) => (
            <div key={badge.label} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${badge.color}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
              {badge.label}
            </div>
          ))}
        </div>
      </div>
      <div className="px-4 py-3">
        <p className="font-bold text-gray-900 text-sm mb-1 line-clamp-1">{platform.title}</p>
        <div className="space-y-0.5 mb-2">
          <p className="text-xs text-gray-500 line-clamp-1">{platform.scheduleText}</p>
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <MapPin size={11} />
            <span className="line-clamp-1">{platform.location}</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <Users size={12} />
            <span>{platform.approvedMemberCount}명 참여</span>
          </div>
          <div className="flex items-center gap-0.5 text-xs text-blue-500 font-medium">
            <span>자세히</span>
            <ChevronRight size={12} />
          </div>
        </div>
      </div>
    </button>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="py-20 flex flex-col items-center text-gray-300">
      <LayoutGrid size={44} strokeWidth={1} />
      <p className="mt-3 text-sm">{label}</p>
    </div>
  );
}

type TabKey = 'recruiting' | 'operating' | 'ended' | 'activity';

export function PlatformPage() {
  const { currentUser } = useAuth();
  const { platforms } = usePlatform();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>('recruiting');
  const activitiesQuery = usePlatformActivities();
  const activities = activitiesQuery.data ?? [];

  // 실제 카카오 로그인 사용자는 백엔드에 소속 제한이 없으므로 무조건 허용, 목업 로그인만 소속으로 체크
  const isYouthMember =
    currentUser?.authSource === 'kakao' || currentUser?.department === '청년부';

  // 모집중/운영중은 서로 독립적이라 같은 플랫폼이 두 탭에 동시에 나타날 수 있다(의도된 동작).
  const approved = platforms.filter((p) => p.approvalStatus === 'APPROVED');
  const recruiting = approved.filter((p) => p.recruiting);
  const operating  = approved.filter((p) => p.operating);
  const ended      = approved.filter((p) => p.closedStatus !== null);

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: 'recruiting', label: '모집중',  count: recruiting.length },
    { key: 'operating',  label: '운영중',  count: operating.length  },
    { key: 'ended',      label: '종료',    count: ended.length      },
    { key: 'activity',   label: '활동',    count: activities.length },
  ];

  const renderList = (list: Platform[]) => {
    if (list.length === 0) return <EmptyState label="플랫폼이 없습니다" />;
    return (
      <div className="grid grid-cols-2 gap-3">
        {list.map((p) => (
          <PlatformCard key={p.id} platform={p} onPress={() => navigate(`/platform/${p.id}`)} />
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 pt-5 pb-0">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">플랫폼</h1>
            <p className="text-xs text-gray-400 mt-0.5">청년부 동아리 & 모임</p>
          </div>
          {isYouthMember && (
            <button
              onClick={() => navigate('/platform/propose')}
              className="flex items-center gap-1.5 bg-blue-600 text-white px-3.5 py-2 rounded-xl text-xs font-semibold active:bg-blue-700 transition"
            >
              <Plus size={14} />
              제안하기
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                tab.key === 'activity'
                  ? activeTab === tab.key ? 'border-purple-600 text-purple-600' : 'border-transparent text-purple-400'
                  : activeTab === tab.key ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-400'
              }`}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  tab.key === 'activity'
                    ? activeTab === tab.key ? 'bg-purple-100 text-purple-600' : 'bg-purple-50 text-purple-500'
                    : activeTab === tab.key ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-4 py-4">
        {activeTab === 'recruiting' && renderList(recruiting)}
        {activeTab === 'operating'  && renderList(operating)}
        {activeTab === 'ended'      && renderList(ended)}
        {activeTab === 'activity' && (
          <ActivityFeed
            activities={activities}
            isLoading={activitiesQuery.isLoading}
            isError={activitiesQuery.isError}
            showPlatformTitle
          />
        )}
      </div>
    </div>
  );
}
