import type {
  ApiResponsePageResponsePlatformActivitySummaryResponse,
  ApiResponsePlatformActivityDetailResponse,
  PlatformActivityCommentResponse,
  PlatformActivityDetailResponse,
  PlatformActivitySummaryResponse,
} from './model'
import type { PlatformActivity, PlatformActivityComment } from '../types'

function required<T>(value: T | null | undefined, field: string): T {
  if (value === undefined || value === null) {
    throw new Error(`활동기록 API 응답에 ${field}가 없습니다.`)
  }
  return value
}

export function toPlatformActivity(
  dto: PlatformActivitySummaryResponse | PlatformActivityDetailResponse,
): PlatformActivity {
  return {
    id: required(dto.id, 'id'),
    platformId: required(dto.platformId, 'platformId'),
    platformTitle: required(dto.platformTitle, 'platformTitle'),
    imageUrl: dto.imageUrl ?? null,
    content: dto.content ?? null,
    writer: dto.writer ?? null,
    createdAt: required(dto.createdAt, 'createdAt'),
    likeCount: dto.likeCount ?? 0,
    commentCount: dto.commentCount ?? 0,
    likedByMe: dto.likedByMe ?? false,
  }
}

function toComment(dto: PlatformActivityCommentResponse): PlatformActivityComment {
  return {
    commentId: required(dto.commentId, 'commentId'),
    writer: dto.writer ?? null,
    content: dto.content ?? '',
    createdAt: required(dto.createdAt, 'createdAt'),
  }
}

export function toPlatformActivitiesFromResponse(
  response: ApiResponsePageResponsePlatformActivitySummaryResponse,
): PlatformActivity[] {
  const page = required(response.data, 'data')
  return required(page.content, 'data.content').map(toPlatformActivity)
}

export function toPlatformActivityDetailFromResponse(
  response: ApiResponsePlatformActivityDetailResponse,
): PlatformActivity & { comments: PlatformActivityComment[] } {
  const dto = required(response.data, 'data')
  return { ...toPlatformActivity(dto), comments: (dto.comments ?? []).map(toComment) }
}
