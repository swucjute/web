import { useQueryClient, type Query } from '@tanstack/react-query'
import {
  getGetActivityQueryKey,
  useAddLike,
  useCreateComment,
  useGetActivities,
  useGetActivity,
  useRemoveLike,
} from '../api/generated/platform-activity/platform-activity'
import type { ApiResponsePageResponsePlatformActivitySummaryResponse } from '../api/model'
import {
  toPlatformActivitiesFromResponse,
  toPlatformActivityDetailFromResponse,
} from '../api/platformActivityAdapter'

const ACTIVITIES_PATH = '/api/v1/platform-activities'
const PAGE_SIZE = 60

const isActivityQuery = (query: Query) =>
  typeof query.queryKey[0] === 'string' && query.queryKey[0].startsWith(ACTIVITIES_PATH)

/** 활동 게시글 목록. platformId를 주면 해당 플랫폼 글만 조회한다(플랫폼 상세의 활동 탭). */
export function usePlatformActivities(platformId?: number) {
  const params = platformId === undefined
    ? { page: 0, size: PAGE_SIZE }
    : { platformId, page: 0, size: PAGE_SIZE }
  return useGetActivities(params, {
    query: {
      enabled: platformId === undefined || Number.isFinite(platformId),
      select: toPlatformActivitiesFromResponse,
    },
  })
}

/** 게시글 상세(댓글 포함). 댓글 패널을 열었을 때만 조회한다. */
export function usePlatformActivityDetail(activityId: number, enabled: boolean) {
  return useGetActivity(activityId, {
    query: { enabled, select: toPlatformActivityDetailFromResponse },
  })
}

/**
 * 좋아요 토글. 목록 캐시를 먼저 갱신(낙관적 업데이트)해 하트가 즉시 반응하게 하고,
 * 실패하면 이전 상태로 되돌린 뒤 서버 값으로 다시 맞춘다.
 */
export function useToggleActivityLike() {
  const queryClient = useQueryClient()
  const addLike = useAddLike()
  const removeLike = useRemoveLike()

  return async (activityId: number, liked: boolean) => {
    const snapshots = queryClient.getQueriesData<ApiResponsePageResponsePlatformActivitySummaryResponse>({
      predicate: isActivityQuery,
    })
    queryClient.setQueriesData<ApiResponsePageResponsePlatformActivitySummaryResponse>(
      { predicate: (q) => isActivityQuery(q) && q.queryKey.length === 2 },
      (prev) => {
        if (!prev?.data?.content) return prev
        return {
          ...prev,
          data: {
            ...prev.data,
            content: prev.data.content.map((a) =>
              a.id === activityId
                ? { ...a, likedByMe: !liked, likeCount: (a.likeCount ?? 0) + (liked ? -1 : 1) }
                : a,
            ),
          },
        }
      },
    )
    try {
      if (liked) await removeLike.mutateAsync({ activityId })
      else await addLike.mutateAsync({ activityId })
    } catch (err) {
      snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data))
      throw err
    } finally {
      await queryClient.invalidateQueries({ predicate: isActivityQuery })
    }
  }
}

/** 댓글 작성 후 해당 게시글 상세와 목록(댓글 수)을 다시 불러온다. */
export function useAddActivityComment() {
  const queryClient = useQueryClient()
  const createComment = useCreateComment()

  return async (activityId: number, content: string) => {
    await createComment.mutateAsync({ activityId, data: { content } })
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getGetActivityQueryKey(activityId) }),
      queryClient.invalidateQueries({ predicate: isActivityQuery }),
    ])
  }
}
