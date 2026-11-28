import React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useSelector } from 'react-redux'
import {
    FaChevronRight,
    FaCompress,
    FaExclamationTriangle,
    FaExpand,
    FaFilm,
    FaHeadphones,
    FaHeart,
    FaLightbulb,
    FaPlay,
    FaServer,
    FaShareAlt,
    FaStepBackward,
    FaStepForward,
    FaSyncAlt,
    FaUsers,
} from 'react-icons/fa'
import type { ReduxState } from 'store'
import WatchTogetherPopover from 'components/watch/WatchTogetherPopover'
import { FALLBACK_POSTER, imageUrl } from 'utils'
import { useSiteConfig } from 'utils/SiteConfigContext'
import { triggerButtonPopunder, PopunderTriggerKey } from 'utils/popunderTrigger'
import { useAds } from 'contexts/AdContext'
import type { Episode } from 'interfaces'
import type { CinemaServerOption } from './MeoPhimCinemaPlayer'

export interface ServerGroupTab {
    key: string
    label: string
    episodes: Episode[]
}

export interface ServerSectionTab {
    id: string
    name: string
    code?: string
    server_type?: string
    display_badge?: string
    priority?: number
    episodeCount: number
    audioGroups: ServerGroupTab[]
}

export interface EpisodeRangeTab {
    label: string
    start: number
    end: number
}

export interface WatchStageProps {
    movie: any
    poster?: string
    backdropImg?: string
    movieYear: string | number
    breadcrumbCategoryLabel: string
    breadcrumbCategoryHref: string
    isSingleMovie: boolean
    isSeriesMovie: boolean
    showPlayer: boolean
    theaterMode: boolean
    lightsOff: boolean
    autoNext: boolean
    isBookmarked: boolean
    hasNoEpisodes: boolean
    isEpisodesSyncing: boolean
    hasTrailer: boolean
    showTrailerNotice: boolean
    activeEpisode: Episode | null
    currentEpisodes: Episode[]
    visibleEpisodes: Episode[]
    episodeRangeTabs: EpisodeRangeTab[]
    activeRangeIndex: number
    serverSections?: ServerSectionTab[]
    activeServerSectionId?: string
    serverGroupTabs: ServerGroupTab[]
    selectedServerGroup: string
    activeEpisodeServers: CinemaServerOption[]
    activeServerId: string
    hasPrevEp: boolean
    hasNextEp: boolean
    watchServerNotice?: string
    playerNode: React.ReactNode
    onPlayMovieDirect: () => void
    onPlayEpisode: (ep: Episode) => void
    onSelectServerSection?: (sectionId: string) => void
    onSelectServerGroup: (groupKey: string) => void
    onSwitchServer: (serverId: string) => void
    onSelectRangeIndex: (idx: number) => void
    onPrevEpisode: () => void
    onNextEpisode: () => void
    onToggleAutoNext: () => void
    onToggleBookmark: () => void
    onShare: () => void
    onToggleLightsOff: () => void
    onToggleTheaterMode: () => void
    onOpenReportModal: () => void
    onOpenTrailerModal: () => void
    onRetryFetchEpisodes: () => void
}

const getEpisodeSeason = (ep?: Episode | null): number => {
    const s = Number(ep?.season)
    return Number.isFinite(s) && s > 0 ? s : 1
}

const isSameEpisode = (a?: Episode | null, b?: Episode | null): boolean => {
    if (!a || !b) return false
    if (a._id && b._id && a._id !== 'main' && b._id !== 'main') {
        return String(a._id) === String(b._id)
    }
    const slugA = String((a as any).slug || '').trim()
    const slugB = String((b as any).slug || '').trim()
    if (slugA && slugB) {
        return slugA === slugB && getEpisodeSeason(a) === getEpisodeSeason(b)
    }
    return getEpisodeSeason(a) === getEpisodeSeason(b) && Number(a.number) === Number(b.number)
}

const WatchStage: React.FC<WatchStageProps> = ({
    movie,
    poster,
    backdropImg,
    movieYear,
    breadcrumbCategoryLabel,
    breadcrumbCategoryHref,
    isSingleMovie,
    showPlayer,
    theaterMode,
    lightsOff,
    autoNext,
    isBookmarked,
    hasNoEpisodes,
    isEpisodesSyncing,
    hasTrailer,
    showTrailerNotice,
    activeEpisode,
    currentEpisodes,
    visibleEpisodes,
    episodeRangeTabs,
    activeRangeIndex,
    serverSections = [],
    activeServerSectionId,
    serverGroupTabs,
    selectedServerGroup,
    activeEpisodeServers,
    activeServerId,
    hasPrevEp,
    hasNextEp,
    watchServerNotice,
    playerNode,
    onPlayMovieDirect,
    onPlayEpisode,
    onSelectServerSection,
    onSelectServerGroup,
    onSwitchServer,
    onSelectRangeIndex,
    onPrevEpisode,
    onNextEpisode,
    onToggleAutoNext,
    onToggleBookmark,
    onShare,
    onToggleLightsOff,
    onToggleTheaterMode,
    onOpenReportModal,
    onOpenTrailerModal,
    onRetryFetchEpisodes,
}) => {
    const router = useRouter()
    const { config: siteConfig } = useSiteConfig()
    const { getAdsForPosition, adsEnabled, isVip, trackImpression, trackClick } = useAds()
    const userInfo = useSelector((state: ReduxState) => state.userLogin?.userInfo)
    const [wtOpenTarget, setWtOpenTarget] = React.useState<'mobile' | 'desktop' | null>(null)
    const wtMobileRef = React.useRef<HTMLDivElement>(null)
    const wtDesktopRef = React.useRef<HTMLDivElement>(null)

    React.useEffect(() => {
        if (!wtOpenTarget) return
        const handleOutside = (e: MouseEvent) => {
            const targetNode = e.target as Node
            if (wtOpenTarget === 'mobile' && wtMobileRef.current && !wtMobileRef.current.contains(targetNode)) {
                setWtOpenTarget(null)
            } else if (wtOpenTarget === 'desktop' && wtDesktopRef.current && !wtDesktopRef.current.contains(targetNode)) {
                setWtOpenTarget(null)
            }
        }
        document.addEventListener('mousedown', handleOutside)
        return () => document.removeEventListener('mousedown', handleOutside)
    }, [wtOpenTarget])

    const wtMovieContext = React.useMemo(
        () => ({
            movie_id: movie?._id ? String(movie._id) : '',
            movie_slug: movie?.slug ? String(movie.slug) : '',
            movie_title: movie?.name ? String(movie.name) : '',
            movie_poster: poster || movie?.poster_url || movie?.thumb_url || '',
            episode_id: activeEpisode?._id ? String(activeEpisode._id) : '',
            episode_name: activeEpisode?.name ? String(activeEpisode.name) : '',
        }),
        [
            movie?._id,
            movie?.slug,
            movie?.name,
            movie?.poster_url,
            movie?.thumb_url,
            poster,
            activeEpisode?._id,
            activeEpisode?.name,
        ]
    )

    const firePopunder = React.useCallback(
        (triggerKey: PopunderTriggerKey) => {
            triggerButtonPopunder({
                triggerKey,
                siteConfig,
                getAdsForPosition,
                adsEnabled,
                isVip,
                pathname: router?.pathname,
                trackImpression,
                trackClick,
            })
        },
        [siteConfig, getAdsForPosition, adsEnabled, isVip, router?.pathname, trackImpression, trackClick]
    )

    const showDesktopRightSidebar = (!isSingleMovie || hasNoEpisodes) && !theaterMode
    const showBelowStagePanel = !isSingleMovie || hasNoEpisodes
    const hasMultipleSeasons = React.useMemo(() => {
        const seasons = new Set<number>()
        currentEpisodes.forEach((ep) => seasons.add(getEpisodeSeason(ep)))
        return seasons.size > 1
    }, [currentEpisodes])

    const floatingServerPills = React.useMemo(() => {
        if (serverSections && serverSections.length > 1 && onSelectServerSection) {
            return serverSections.map((sec) => ({
                id: sec.id,
                label: sec.name,
                display_badge: sec.display_badge,
                isSection: true,
            }))
        }
        return activeEpisodeServers.map((sv) => ({
            id: sv.id,
            label: sv.label,
            display_badge: sv.display_badge,
            isSection: false,
        }))
    }, [serverSections, onSelectServerSection, activeEpisodeServers])

    const handleFloatingServerPillClick = React.useCallback(
        (pill: { id: string; isSection: boolean }) => {
            if (pill.isSection && onSelectServerSection) {
                onSelectServerSection(pill.id)
            } else {
                onSwitchServer(pill.id)
            }
        },
        [onSelectServerSection, onSwitchServer]
    )

    const renderServerSectionTabs = (compact = false) => {
        if (!serverSections || serverSections.length === 0) return null
        if (serverSections.length === 1) {
            const onlySec = serverSections[0]
            return (
                <div
                    data-no-popunder="true"
                    data-server-selector="true"
                    className={`flex flex-wrap items-center gap-1.5 ${compact ? 'mb-2' : 'mb-2.5'}`}
                >
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/[0.1] text-white text-[11px] font-bold">
                        <FaServer className="text-[#FF5500] text-[10px] shrink-0" />
                        <span>{onlySec.name}</span>
                        {onlySec.display_badge && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] font-extrabold uppercase">
                                {onlySec.display_badge}
                            </span>
                        )}
                        <span className="text-[10px] text-slate-300 font-semibold">
                            ({onlySec.episodeCount} tập)
                        </span>
                    </span>
                </div>
            )
        }
        return (
            <div
                data-no-popunder="true"
                data-server-selector="true"
                className={`flex flex-wrap items-center gap-1.5 ${
                    compact ? 'pb-2.5 mb-2.5 border-b border-white/[0.06]' : 'pb-3 mb-3 border-b border-white/[0.06]'
                }`}
            >
                <span className="text-[11px] text-slate-400 font-semibold inline-flex items-center gap-1 mr-0.5 shrink-0">
                    <FaServer className="text-[#FF5500] text-[10px]" />
                    <span>Máy chủ:</span>
                </span>
                {serverSections.map((section) => {
                    const isSelected = (activeServerSectionId || serverSections[0]?.id) === section.id
                    return (
                        <button
                            key={section.id}
                            type="button"
                            data-no-popunder="true"
                            data-server-selector="true"
                            onClick={() => {
                                onSelectServerSection?.(section.id)
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                                isSelected
                                    ? 'bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white shadow-[0_4px_12px_rgba(255,85,0,0.4)]'
                                    : 'bg-[#1A1A24] hover:bg-[#252534] text-slate-300 hover:text-white border border-white/[0.06]'
                            }`}
                        >
                            <span>{section.name}</span>
                            {section.display_badge && (
                                <span className="px-1.5 py-0.2 rounded bg-black/35 text-[9px] font-extrabold uppercase tracking-wide text-amber-300 border border-white/10">
                                    {section.display_badge}
                                </span>
                            )}
                            <span className="text-[10px] opacity-80">({section.episodeCount} tập)</span>
                        </button>
                    )
                })}
            </div>
        )
    }

    const renderAudioGroupTabs = (compact = false) => {
        const realAudioTabs = serverGroupTabs.filter(
            (group) => Array.isArray(group.episodes) && group.episodes.length > 0
        )
        if (realAudioTabs.length === 0) return null
        if (realAudioTabs.length === 1) {
            return (
                <div
                    data-no-popunder="true"
                    data-server-selector="true"
                    className={`flex items-center gap-1.5 ${compact ? 'mb-2.5' : 'mb-3'}`}
                >
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FF5500]/15 border border-[#FF5500]/35 text-[#ff9a3c] text-[11px] font-bold">
                        <FaHeadphones className="text-[10px]" />
                        <span>{realAudioTabs[0].label}</span>
                        <span className="text-[10px] opacity-80">({realAudioTabs[0].episodes.length})</span>
                    </span>
                </div>
            )
        }
        return (
            <div
                data-no-popunder="true"
                data-server-selector="true"
                className={`flex flex-wrap items-center gap-1.5 ${compact ? 'pb-2.5 mb-2.5 border-b border-white/[0.06]' : 'pb-3 mb-3 border-b border-white/[0.06]'}`}
            >
                {realAudioTabs.map((group) => {
                    const isSelected = selectedServerGroup === group.key
                    return (
                        <button
                            key={group.key}
                            type="button"
                            data-no-popunder="true"
                            data-server-selector="true"
                            onClick={() => {
                                onSelectServerGroup(group.key)
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                                isSelected
                                    ? 'bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white shadow-[0_4px_12px_rgba(255,85,0,0.4)]'
                                    : 'bg-[#1A1A24] hover:bg-[#252534] text-slate-300 hover:text-white border border-white/[0.06]'
                            }`}
                        >
                            <FaHeadphones className="text-[10px] shrink-0" />
                            <span>{group.label}</span>
                            <span className="text-[10px] opacity-75">({group.episodes.length})</span>
                        </button>
                    )
                })}
            </div>
        )
    }

    const renderEmptyStateBox = () => (
        <div
            data-no-popunder="true"
            className="py-6 px-3 text-center space-y-3"
        >
            <div className="w-10 h-10 mx-auto rounded-full bg-white/[0.05] border border-white/10 flex items-center justify-center text-[#FF5500]">
                {isEpisodesSyncing ? (
                    <FaSyncAlt className="text-base animate-spin" />
                ) : (
                    <FaFilm className="text-base" />
                )}
            </div>
            <p className="text-xs font-semibold text-white/90 leading-relaxed">
                {isEpisodesSyncing
                    ? 'Đang đồng bộ danh sách tập từ máy chủ...'
                    : hasTrailer && showTrailerNotice
                    ? 'Phim hiện chỉ có bản Trailer / Sắp khởi chiếu'
                    : 'Phim hiện chưa có nguồn phát khả dụng'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                    type="button"
                    data-no-popunder="true"
                    onClick={onRetryFetchEpisodes}
                    className="px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-bold transition cursor-pointer border border-white/15 inline-flex items-center gap-1.5"
                >
                    <FaSyncAlt className={`text-[11px] ${isEpisodesSyncing ? 'animate-spin' : ''}`} />
                    <span>Thử tải lại tập</span>
                </button>
                {hasTrailer && (
                    <button
                        type="button"
                        data-no-popunder="true"
                        onClick={onOpenTrailerModal}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white text-xs font-bold shadow-md hover:brightness-110 transition cursor-pointer inline-flex items-center gap-1.5"
                    >
                        <FaFilm className="text-[11px]" />
                        <span>Xem Trailer</span>
                    </button>
                )}
            </div>
        </div>
    )

    return (
        <div className="max-w-[1680px] mx-auto pt-[60px] md:pt-[84px] pb-6 sm:pb-8 px-0 sm:px-6 lg:px-12 xl:px-16 relative z-10">
            {/* Compact Mobile Breadcrumbs (< sm) */}
            <nav className="sm:hidden px-3 pb-2 text-[11px] text-slate-400 flex items-center gap-1.5 overflow-hidden">
                <Link href="/phimhay">
                    <a className="hover:text-white transition-colors shrink-0">Trang Chủ</a>
                </Link>
                <FaChevronRight className="text-[8px] text-slate-600 shrink-0" />
                <Link href={breadcrumbCategoryHref}>
                    <a className="hover:text-white transition-colors shrink-0">
                        {breadcrumbCategoryLabel}
                    </a>
                </Link>
                <FaChevronRight className="text-[8px] text-slate-600 shrink-0" />
                <span className="text-white font-medium truncate">{movie.name}</span>
            </nav>

            {/* Desktop / Tablet Breadcrumbs (>= sm) */}
            <nav className="hidden sm:flex text-xs text-slate-400 mb-4 items-center gap-2">
                <Link href="/phimhay">
                    <a className="hover:text-white transition-colors">Trang Chủ</a>
                </Link>
                <FaChevronRight className="text-[9px] text-slate-600" />
                <Link href={breadcrumbCategoryHref}>
                    <a className="hover:text-white transition-colors">{breadcrumbCategoryLabel}</a>
                </Link>
                <FaChevronRight className="text-[9px] text-slate-600" />
                <span className="text-white font-medium truncate max-w-xs sm:max-w-md">
                    {movie.name}
                </span>
            </nav>

            {/* Cinema Player Stage with Ambient Theater Backlight */}
            <div className="relative isolate w-full">
                {/* Ambient Theater Backlight */}
                <div className="absolute -inset-6 bg-gradient-to-tr from-[#FF5500]/20 via-amber-500/5 to-transparent blur-[110px] -z-10 pointer-events-none transition-opacity duration-700" />

                {/* Smart Conditional Player Layout (Single Movie vs Multi-Episode Series / Syncing) */}
                <div
                    className={
                        !showDesktopRightSidebar
                            ? 'w-full'
                            : 'grid lg:grid-cols-[74%_26%] gap-0 sm:rounded-2xl overflow-hidden border-y sm:border border-white/[0.08] shadow-2xl bg-[#13131A]'
                    }
                >
                    {/* Video Player Stage - Persistent Single Container */}
                    <div
                        data-no-popunder="true"
                        data-player-stage="true"
                        className={
                            !showDesktopRightSidebar
                                ? 'protect-no-select w-full aspect-video sm:rounded-2xl overflow-hidden bg-black shadow-2xl relative border-y sm:border border-white/[0.08]'
                                : 'protect-no-select w-full aspect-video bg-black relative overflow-hidden'
                        }
                    >
                        {showPlayer && activeEpisode ? (
                            playerNode
                        ) : (
                            <div className="w-full h-full relative overflow-hidden group">
                                <img
                                    src={imageUrl(backdropImg)}
                                    alt={movie.name}
                                    referrerPolicy="no-referrer"
                                    onError={(e: any) => {
                                        const target = e.currentTarget
                                        const fallbackPoster = poster ? imageUrl(poster) : ''
                                        if (
                                            fallbackPoster &&
                                            target.src !== fallbackPoster &&
                                            !target.dataset.triedPoster
                                        ) {
                                            target.dataset.triedPoster = 'true'
                                            target.src = fallbackPoster
                                        } else {
                                            target.src = FALLBACK_POSTER
                                        }
                                    }}
                                    className="w-full h-full object-cover opacity-50 group-hover:scale-105 transition-transform duration-700"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#07070B] via-black/40 to-black/70 pointer-events-none" />
                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_20%,rgba(0,0,0,0.85)_100%)] pointer-events-none" />

                                {/* Mobile Centered 56x56 Tap Button (sm:hidden — clean, unclipped) */}
                                <div className="sm:hidden absolute inset-0 flex items-center justify-center z-10">
                                    <div className="relative flex items-center justify-center">
                                        {!showTrailerNotice && (
                                            <span className="absolute inset-0 rounded-full bg-[#FF5500] animate-ping opacity-35 pointer-events-none" />
                                        )}
                                        <button
                                            type="button"
                                            data-no-popunder="true"
                                            onClick={() => {
                                                if (showTrailerNotice) {
                                                    if (hasTrailer) onOpenTrailerModal()
                                                    else onRetryFetchEpisodes()
                                                } else {
                                                    onPlayMovieDirect()
                                                    firePopunder('player_play_pause')
                                                }
                                            }}
                                            aria-label={
                                                showTrailerNotice
                                                    ? hasTrailer
                                                        ? 'Xem Trailer'
                                                        : 'Thử tải lại tập'
                                                    : 'Xem Phim Ngay'
                                            }
                                            className="relative w-14 h-14 rounded-full bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white shadow-[0_8px_28px_rgba(255,85,0,0.65)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                                        >
                                            {showTrailerNotice ? (
                                                hasTrailer ? (
                                                    <FaFilm className="text-lg" />
                                                ) : (
                                                    <FaSyncAlt
                                                        className={`text-lg ${
                                                            isEpisodesSyncing ? 'animate-spin' : ''
                                                        }`}
                                                    />
                                                )
                                            ) : (
                                                <FaPlay className="text-lg ml-0.5" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* Center Initial Play Overlay with Dual-Ring Radar Pulse (>= sm) */}
                                <div className="hidden sm:flex absolute inset-0 flex-col items-center justify-center p-4 text-center z-10">
                                    {showTrailerNotice ? (
                                        <>
                                            <div className="mb-3">
                                                <span className="px-3 py-1 rounded-full bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white text-[11px] font-bold uppercase tracking-wider shadow-md">
                                                    {hasTrailer
                                                        ? 'PHIM SẮP KHỞI CHIẾU • BẢN TRAILER'
                                                        : 'CHƯA CÓ NGUỒN PHÁT'}
                                                </span>
                                            </div>
                                            <h2 className="text-xl md:text-3xl font-extrabold text-white drop-shadow-md mb-2 max-w-xl">
                                                {movie.name}
                                            </h2>
                                            {movie.origin_name && (
                                                <p className="text-xs md:text-sm text-slate-300/80 drop-shadow mb-3">
                                                    {movie.origin_name} ({movieYear})
                                                </p>
                                            )}
                                            <p className="text-xs sm:text-sm text-slate-300/90 max-w-md mx-auto mb-6">
                                                {isEpisodesSyncing
                                                    ? 'Hệ thống đang đồng bộ danh sách tập phát sóng...'
                                                    : hasTrailer
                                                    ? 'Phim hiện chỉ có bản Trailer / Sắp khởi chiếu'
                                                    : 'Phim hiện chưa có nguồn phát khả dụng'}
                                            </p>
                                            <div className="flex items-center gap-3">
                                                {hasTrailer && (
                                                    <button
                                                        type="button"
                                                        data-no-popunder="true"
                                                        onClick={onOpenTrailerModal}
                                                        className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5500] to-[#E50914] hover:brightness-110 text-white font-bold text-sm shadow-[0_8px_25px_rgba(255,85,0,0.4)] transition-all duration-300 hover:-translate-y-0.5 active:scale-95 uppercase tracking-wide flex items-center gap-2 cursor-pointer"
                                                    >
                                                        <FaFilm className="text-xs" />
                                                        <span>XEM TRAILER</span>
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    data-no-popunder="true"
                                                    onClick={onRetryFetchEpisodes}
                                                    className="px-6 py-2.5 rounded-xl bg-white/[0.1] hover:bg-white/[0.18] text-white font-bold text-sm border border-white/15 transition-all duration-300 hover:-translate-y-0.5 active:scale-95 uppercase tracking-wide flex items-center gap-2 cursor-pointer"
                                                >
                                                    <FaSyncAlt
                                                        className={`text-xs ${
                                                            isEpisodesSyncing ? 'animate-spin' : ''
                                                        }`}
                                                    />
                                                    <span>THỬ TẢI LẠI TẬP</span>
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="relative mb-5 flex items-center justify-center">
                                                <span className="absolute inset-0 rounded-full bg-[#FF5500] animate-ping opacity-35 pointer-events-none" />
                                                <span className="absolute -inset-2.5 rounded-full border border-[#FF5500]/40 animate-pulse pointer-events-none" />
                                                <button
                                                    type="button"
                                                    data-no-popunder="true"
                                                    onClick={() => {
                                                        onPlayMovieDirect()
                                                        firePopunder('player_play_pause')
                                                    }}
                                                    className="relative w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white shadow-[0_8px_30px_rgba(255,85,0,0.6)] flex items-center justify-center hover:scale-110 active:scale-95 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
                                                    title="Xem Phim Ngay"
                                                    aria-label="Xem Phim Ngay"
                                                >
                                                    <FaPlay className="text-xl md:text-2xl ml-1" />
                                                </button>
                                            </div>

                                            <h2 className="text-xl md:text-3xl font-extrabold text-white drop-shadow-md mb-2 max-w-xl">
                                                {movie.name}
                                            </h2>
                                            {movie.origin_name && (
                                                <p className="text-xs md:text-sm text-slate-300/80 drop-shadow mb-5">
                                                    {movie.origin_name} ({movieYear})
                                                </p>
                                            )}

                                            <button
                                                type="button"
                                                data-no-popunder="true"
                                                onClick={() => {
                                                    onPlayMovieDirect()
                                                    firePopunder('player_play_pause')
                                                }}
                                                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5500] to-[#E50914] hover:brightness-110 text-white font-bold text-sm shadow-[0_8px_25px_rgba(255,85,0,0.4)] transition-all duration-300 hover:-translate-y-0.5 active:scale-95 uppercase tracking-wide flex items-center gap-2 cursor-pointer"
                                            >
                                                <FaPlay className="text-xs" />
                                                <span>XEM PHIM NGAY</span>
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right 26% Vertical Glass Episode List (Desktop standard mode) */}
                    {showDesktopRightSidebar && (
                        <div
                            data-no-popunder="true"
                            data-episode-selector="true"
                            className="hidden lg:flex bg-[#13131A] backdrop-blur-2xl border-l border-white/[0.08] rounded-r-2xl max-h-[540px] flex-col p-4 overflow-y-auto"
                        >
                            {/* Panel Header */}
                            <div className="pb-3 mb-3 border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
                                <div>
                                    <span className="text-sm font-bold text-white">Danh sách tập</span>
                                    <span className="text-xs text-slate-400 ml-2">
                                        ({currentEpisodes.length} tập)
                                    </span>
                                </div>
                            </div>

                            {/* Separate Server Section Tabs (Server 1, Server 2 - OPhim, ...) */}
                            {renderServerSectionTabs(true)}

                            {/* Multi-server Audio / Language Switcher Tabs (Vietsub / Thuyết Minh / Lồng Tiếng) */}
                            {renderAudioGroupTabs(true)}

                            {hasNoEpisodes ? (
                                renderEmptyStateBox()
                            ) : (
                                <>
                                    {/* Range Selector inside Sidebar when > 30 episodes */}
                                    {episodeRangeTabs.length > 0 && (
                                        <div className="flex flex-wrap items-center gap-1.5 pb-3 mb-3 border-b border-white/[0.06] shrink-0">
                                            {episodeRangeTabs.map((tab, idx) => (
                                                <button
                                                    key={tab.label}
                                                    type="button"
                                                    data-no-popunder="true"
                                                    data-episode-selector="true"
                                                    onClick={() => onSelectRangeIndex(idx)}
                                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                                                        activeRangeIndex === idx
                                                            ? 'bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white shadow-sm'
                                                            : 'bg-[#1A1A24] text-slate-400 hover:text-white hover:bg-[#252534]'
                                                    }`}
                                                >
                                                    {tab.label}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {/* Episode Buttons Grid */}
                                    <div className="grid grid-cols-4 gap-2 overflow-y-auto pr-1">
                                        {visibleEpisodes.map((ep) => {
                                            const epSeason = getEpisodeSeason(ep)
                                            const isActive =
                                                showPlayer && isSameEpisode(activeEpisode, ep)
                                            const epKey = ep._id || `s${epSeason}-e${ep.number}`
                                            const epButtonLabel = hasMultipleSeasons
                                                ? `S${epSeason}·${ep.number}`
                                                : String(ep.number)
                                            return (
                                                <button
                                                    key={epKey}
                                                    type="button"
                                                    data-no-popunder="true"
                                                    data-episode-selector="true"
                                                    onClick={() => {
                                                        onPlayEpisode(ep)
                                                    }}
                                                    className={
                                                        isActive
                                                            ? 'bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white font-bold shadow-[0_4px_15px_rgba(255,85,0,0.5)] rounded-xl transition-all duration-200 active:scale-95 h-10 flex items-center justify-center text-sm cursor-pointer px-1'
                                                            : 'bg-[#1A1A24] hover:bg-[#252534] text-slate-300 hover:text-white rounded-xl transition-all duration-200 hover:-translate-y-0.5 active:scale-95 h-10 flex items-center justify-center font-medium text-sm cursor-pointer px-1'
                                                    }
                                                    title={
                                                        hasMultipleSeasons
                                                            ? `Mùa ${epSeason} - ${ep.name || `Tập ${ep.number}`}`
                                                            : ep.name || `Tập ${ep.number}`
                                                    }
                                                >
                                                    {isActive && (
                                                        <span
                                                            className="inline-flex items-end gap-[2px] h-3 mr-1"
                                                            aria-hidden="true"
                                                        >
                                                            <span className="w-[2.5px] bg-white rounded-full eq-bar-1" />
                                                            <span className="w-[2.5px] bg-white rounded-full eq-bar-2" />
                                                            <span className="w-[2.5px] bg-white rounded-full eq-bar-3" />
                                                        </span>
                                                    )}
                                                    <span className="truncate">{epButtonLabel}</span>
                                                </button>
                                            )
                                        })}
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Mobile Pre-Play Title & Unclipped Primary Full-Width CTA (sm:hidden) */}
                {!showPlayer && (
                    <div className="sm:hidden px-3 pt-3 space-y-2.5">
                        <div>
                            <h2 className="text-lg font-extrabold text-white leading-snug">
                                {movie.name}
                            </h2>
                            {movie.origin_name && (
                                <p className="text-xs text-slate-400 mt-0.5">
                                    {movie.origin_name} ({movieYear})
                                </p>
                            )}
                        </div>

                        {showTrailerNotice ? (
                            <div className="flex items-center gap-2">
                                {hasTrailer && (
                                    <button
                                        type="button"
                                        data-no-popunder="true"
                                        onClick={onOpenTrailerModal}
                                        className="flex-1 h-12 rounded-xl bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white font-extrabold text-sm uppercase tracking-wide flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(255,85,0,0.4)] active:scale-[0.98] transition cursor-pointer"
                                    >
                                        <FaFilm className="text-xs" />
                                        <span>XEM TRAILER</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    data-no-popunder="true"
                                    onClick={onRetryFetchEpisodes}
                                    className={`${
                                        hasTrailer ? 'px-4' : 'w-full'
                                    } h-12 rounded-xl bg-white/[0.08] border border-white/15 text-white font-bold text-xs uppercase tracking-wide flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer`}
                                >
                                    <FaSyncAlt
                                        className={`text-xs ${
                                            isEpisodesSyncing ? 'animate-spin' : ''
                                        }`}
                                    />
                                    <span>Thử tải lại tập</span>
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                data-no-popunder="true"
                                onClick={() => {
                                    onPlayMovieDirect()
                                    firePopunder('player_play_pause')
                                }}
                                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white font-extrabold text-sm uppercase tracking-wide flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(255,85,0,0.45)] active:scale-[0.98] transition cursor-pointer"
                            >
                                <FaPlay className="text-xs" />
                                <span>XEM PHIM NGAY</span>
                            </button>
                        )}
                    </div>
                )}

                {/* Mobile Server Switcher & Quick Action Bar (Visible on mobile/tablet < lg) */}
                <div
                    data-no-popunder="true"
                    className="lg:hidden mx-3 sm:mx-0 mt-3 rounded-2xl bg-[#13131A]/95 border border-white/[0.08] p-3 space-y-2.5 shadow-lg"
                >
                    {/* Server Pills */}
                    {floatingServerPills.length > 0 && (
                        <div
                            data-no-popunder="true"
                            data-server-selector="true"
                            className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
                        >
                            <span className="text-[11px] text-slate-400 flex items-center gap-1 shrink-0 mr-0.5">
                                <FaServer className="text-[#FF5500] text-[10px]" />
                                <span>Server:</span>
                            </span>
                            {floatingServerPills.length > 1 ? (
                                floatingServerPills.map((sv) => {
                                    const isSelected = sv.isSection
                                        ? (activeServerSectionId || serverSections[0]?.id) === sv.id
                                        : activeServerId === sv.id
                                    return (
                                        <button
                                            key={sv.id}
                                            type="button"
                                            data-no-popunder="true"
                                            data-server-selector="true"
                                            onClick={() => handleFloatingServerPillClick(sv)}
                                            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                                                isSelected
                                                    ? 'bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white shadow-sm'
                                                    : 'bg-white/[0.06] text-slate-300 active:bg-white/[0.12]'
                                            }`}
                                        >
                                            <span>{sv.label}</span>
                                            {sv.display_badge && (
                                                <span className="px-1.5 py-0.2 rounded bg-black/40 text-[9px] font-extrabold uppercase tracking-wide text-amber-300 border border-white/10">
                                                    {sv.display_badge}
                                                </span>
                                            )}
                                        </button>
                                    )
                                })
                            ) : (
                                <span className="shrink-0 px-2.5 py-1 rounded-xl bg-white/[0.06] border border-white/[0.08] text-xs font-semibold text-white inline-flex items-center gap-1.5">
                                    <span>{floatingServerPills[0].label}</span>
                                    {floatingServerPills[0].display_badge && (
                                        <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] font-extrabold uppercase">
                                            {floatingServerPills[0].display_badge}
                                        </span>
                                    )}
                                </span>
                            )}
                        </div>
                    )}

                    {/* Mobile Multi-Audio Selector (Vietsub / Lồng Tiếng / Thuyết Minh) */}
                    {serverGroupTabs.length > 1 && (
                        <div
                            data-no-popunder="true"
                            data-server-selector="true"
                            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pt-1 border-t border-white/[0.06]"
                        >
                            <span className="text-[11px] text-slate-400 flex items-center gap-1 shrink-0 mr-0.5">
                                <FaHeadphones className="text-[#FF5500] text-[10px]" />
                                <span>Âm thanh:</span>
                            </span>
                            {serverGroupTabs.map((group) => {
                                const isSelected = selectedServerGroup === group.key
                                return (
                                    <button
                                        key={group.key}
                                        type="button"
                                        data-no-popunder="true"
                                        data-server-selector="true"
                                        onClick={() => {
                                            onSelectServerGroup(group.key)
                                        }}
                                        className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                                            isSelected
                                                ? 'bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white shadow-sm'
                                                : 'bg-white/[0.06] text-slate-300 active:bg-white/[0.12]'
                                        }`}
                                    >
                                        <FaHeadphones className="text-[10px]" />
                                        <span>{group.label}</span>
                                    </button>
                                )
                            })}
                        </div>
                    )}

                    {/* Quick Episode Navigation + Actions Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/[0.06]">
                        <div className="flex items-center gap-1.5">
                            {!isSingleMovie && (
                                <>
                                    <button
                                        type="button"
                                        data-no-popunder="true"
                                        disabled={!hasPrevEp}
                                        onClick={onPrevEpisode}
                                        className={`h-9 px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition ${
                                            hasPrevEp
                                                ? 'bg-white/[0.07] text-white active:bg-white/[0.14]'
                                                : 'bg-white/[0.02] text-slate-600'
                                        }`}
                                    >
                                        <FaStepBackward className="text-[10px]" />
                                        <span>Trước</span>
                                    </button>
                                    <button
                                        type="button"
                                        data-no-popunder="true"
                                        disabled={!hasNextEp}
                                        onClick={() => {
                                            onNextEpisode()
                                            firePopunder('player_next_episode')
                                        }}
                                        className={`h-9 px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition ${
                                            hasNextEp
                                                ? 'bg-white/[0.07] text-white active:bg-white/[0.14]'
                                                : 'bg-white/[0.02] text-slate-600'
                                        }`}
                                    >
                                        <span>Sau</span>
                                        <FaStepForward className="text-[10px]" />
                                    </button>
                                    <button
                                        type="button"
                                        data-no-popunder="true"
                                        onClick={onToggleAutoNext}
                                        className={`h-9 px-2.5 rounded-xl text-[11px] font-bold transition ${
                                            autoNext
                                                ? 'bg-[#FF5500]/20 text-[#FF5500] border border-[#FF5500]/40'
                                                : 'bg-white/[0.05] text-slate-400'
                                        }`}
                                    >
                                        Auto: {autoNext ? 'BẬT' : 'TẮT'}
                                    </button>
                                </>
                            )}
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                data-no-popunder="true"
                                onClick={onToggleBookmark}
                                aria-label="Yêu thích"
                                className={`h-9 px-2.5 rounded-xl text-xs flex items-center gap-1 transition ${
                                    isBookmarked
                                        ? 'bg-[#FF5500]/20 text-[#FF5500] font-semibold'
                                        : 'bg-white/[0.05] text-slate-300'
                                }`}
                            >
                                <FaHeart className="text-xs" />
                                <span>{isBookmarked ? 'Đã thích' : 'Thích'}</span>
                            </button>
                            <button
                                type="button"
                                data-no-popunder="true"
                                onClick={onShare}
                                aria-label="Chia sẻ"
                                className="h-9 w-9 rounded-xl bg-white/[0.05] text-slate-300 flex items-center justify-center"
                            >
                                <FaShareAlt className="text-xs" />
                            </button>
                            <div ref={wtMobileRef} data-no-popunder="true" className="relative">
                                <WatchTogetherPopover
                                    isOpen={wtOpenTarget === 'mobile'}
                                    onToggle={() =>
                                        setWtOpenTarget((prev) => (prev === 'mobile' ? null : 'mobile'))
                                    }
                                    onClose={() => setWtOpenTarget(null)}
                                    userInfo={userInfo}
                                    mobile
                                    movieContext={wtMovieContext}
                                    defaultShowCreate
                                    renderTrigger={({ onClick }) => (
                                        <button
                                            type="button"
                                            data-no-popunder="true"
                                            onClick={onClick}
                                            aria-label="Xem cùng nhau"
                                            className="h-9 px-2.5 rounded-xl bg-[#FF5500]/15 border border-[#FF5500]/35 text-[#ff9a3c] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                                        >
                                            <FaUsers className="text-xs" />
                                            <span>Xem chung</span>
                                        </button>
                                    )}
                                />
                            </div>
                            <button
                                type="button"
                                data-no-popunder="true"
                                onClick={onOpenReportModal}
                                aria-label="Báo lỗi"
                                className="h-9 px-2.5 rounded-xl bg-rose-500/15 text-rose-400 text-xs flex items-center gap-1"
                            >
                                <FaExclamationTriangle className="text-xs" />
                                <span>Lỗi</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Unified Floating Control Bar (Desktop >= lg) */}
                <div
                    data-no-popunder="true"
                    className="hidden lg:flex bg-[#13131A]/90 backdrop-blur-xl border border-white/[0.07] rounded-2xl px-5 py-3.5 mt-4 flex flex-wrap items-center justify-between gap-4 shadow-xl"
                >
                    {/* Left: Server Pills + Audio Switcher (for single movie multi-audio) + Prev/Next + Auto-next */}
                    <div className="flex flex-wrap items-center gap-2">
                        {floatingServerPills.length > 1 ? (
                            <div
                                data-no-popunder="true"
                                data-server-selector="true"
                                className="flex flex-wrap items-center gap-2 mr-2"
                            >
                                <span className="text-xs text-slate-400 flex items-center gap-1.5 mr-1">
                                    <FaServer className="text-[#FF5500]" />
                                    <span className="hidden sm:inline font-medium">Server:</span>
                                </span>
                                {floatingServerPills.map((sv) => {
                                    const isSelected = sv.isSection
                                        ? (activeServerSectionId || serverSections[0]?.id) === sv.id
                                        : activeServerId === sv.id
                                    return (
                                        <button
                                            key={sv.id}
                                            type="button"
                                            data-no-popunder="true"
                                            data-server-selector="true"
                                            onClick={() => handleFloatingServerPillClick(sv)}
                                            className={
                                                isSelected
                                                    ? 'bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white font-bold shadow-md rounded-xl px-3 py-1.5 text-xs transition-all cursor-pointer inline-flex items-center gap-1.5'
                                                    : 'bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 rounded-xl px-3 py-1.5 text-xs transition-all hover:-translate-y-0.5 cursor-pointer inline-flex items-center gap-1.5'
                                            }
                                        >
                                            <span>{sv.label}</span>
                                            {sv.display_badge && (
                                                <span className="px-1.5 py-0.2 rounded bg-black/40 text-[9px] font-extrabold uppercase tracking-wide text-amber-300 border border-white/10">
                                                    {sv.display_badge}
                                                </span>
                                            )}
                                        </button>
                                    )
                                })}
                            </div>
                        ) : floatingServerPills.length === 1 ? (
                            <div
                                data-no-popunder="true"
                                data-server-selector="true"
                                className="flex items-center gap-1.5 mr-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-slate-300"
                            >
                                <FaServer className="text-[#FF5500] text-[11px]" />
                                <span className="font-semibold text-white">
                                    {floatingServerPills[0].label}
                                </span>
                                {floatingServerPills[0].display_badge && (
                                    <span className="ml-1 px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] font-extrabold">
                                        {floatingServerPills[0].display_badge}
                                    </span>
                                )}
                            </div>
                        ) : null}

                        {serverGroupTabs.length > 1 && (
                            <div
                                data-no-popunder="true"
                                data-server-selector="true"
                                className="flex flex-wrap items-center gap-1.5 mr-2"
                            >
                                {serverGroupTabs.map((group) => {
                                    const isSelected = selectedServerGroup === group.key
                                    return (
                                        <button
                                            key={group.key}
                                            type="button"
                                            data-no-popunder="true"
                                            data-server-selector="true"
                                            onClick={() => {
                                                onSelectServerGroup(group.key)
                                            }}
                                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                                isSelected
                                                    ? 'bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white shadow-md'
                                                    : 'bg-white/[0.05] hover:bg-white/[0.1] text-slate-300'
                                            }`}
                                        >
                                            <FaHeadphones className="text-[10px]" />
                                            <span>{group.label}</span>
                                        </button>
                                    )
                                })}
                            </div>
                        )}

                        {!isSingleMovie && (
                            <>
                                <button
                                    type="button"
                                    data-no-popunder="true"
                                    disabled={!hasPrevEp}
                                    onClick={onPrevEpisode}
                                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                                        hasPrevEp
                                            ? 'bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 hover:-translate-y-0.5 cursor-pointer'
                                            : 'bg-white/[0.02] text-slate-600 cursor-not-allowed'
                                    }`}
                                    title="Tập trước"
                                >
                                    <FaStepBackward className="text-[10px]" />
                                    <span className="hidden sm:inline">Tập trước</span>
                                </button>

                                <button
                                    type="button"
                                    data-no-popunder="true"
                                    disabled={!hasNextEp}
                                    onClick={() => {
                                        onNextEpisode()
                                        firePopunder('player_next_episode')
                                    }}
                                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                                        hasNextEp
                                            ? 'bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 hover:-translate-y-0.5 cursor-pointer'
                                            : 'bg-white/[0.02] text-slate-600 cursor-not-allowed'
                                    }`}
                                    title="Tập sau"
                                >
                                    <span className="hidden sm:inline">Tập sau</span>
                                    <FaStepForward className="text-[10px]" />
                                </button>

                                <button
                                    type="button"
                                    data-no-popunder="true"
                                    onClick={onToggleAutoNext}
                                    className={`rounded-xl px-3 py-1.5 text-xs transition-all hover:-translate-y-0.5 cursor-pointer ${
                                        autoNext
                                            ? 'bg-[#FF5500]/20 text-[#FF5500] border border-[#FF5500]/40 font-bold'
                                            : 'bg-white/[0.05] hover:bg-white/[0.1] text-slate-400 font-medium'
                                    }`}
                                    title="Tự động chuyển tiếp khi hết tập"
                                >
                                    Tự chuyển tập: {autoNext ? 'BẬT' : 'TẮT'}
                                </button>
                            </>
                        )}
                    </div>

                    {/* Right: Secondary Action Buttons */}
                    <div className="flex items-center gap-4 text-xs md:text-sm text-slate-300">
                        <button
                            type="button"
                            data-no-popunder="true"
                            onClick={onToggleBookmark}
                            className={`group flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer ${
                                isBookmarked ? 'text-[#FF5500] font-semibold' : ''
                            }`}
                            title="Thêm vào danh sách yêu thích"
                        >
                            <FaHeart
                                className={`transition-transform duration-300 group-hover:scale-125 ${
                                    isBookmarked ? 'text-[#FF5500]' : ''
                                }`}
                            />
                            <span className="hidden sm:inline">
                                {isBookmarked ? 'Đã thích' : 'Yêu thích'}
                            </span>
                        </button>

                        <button
                            type="button"
                            data-no-popunder="true"
                            onClick={onShare}
                            className="group flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
                            title="Sao chép đường dẫn chia sẻ phim"
                        >
                            <FaShareAlt className="transition-transform duration-300 group-hover:-rotate-12" />
                            <span className="hidden sm:inline">Chia sẻ</span>
                        </button>

                        <div ref={wtDesktopRef} data-no-popunder="true" className="relative">
                            <WatchTogetherPopover
                                isOpen={wtOpenTarget === 'desktop'}
                                onToggle={() =>
                                    setWtOpenTarget((prev) => (prev === 'desktop' ? null : 'desktop'))
                                }
                                onClose={() => setWtOpenTarget(null)}
                                userInfo={userInfo}
                                movieContext={wtMovieContext}
                                defaultShowCreate
                                renderTrigger={({ onClick }) => (
                                    <button
                                        type="button"
                                        data-no-popunder="true"
                                        onClick={onClick}
                                        className="group flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FF5500]/15 hover:bg-[#FF5500]/25 border border-[#FF5500]/35 text-[#ff9a3c] hover:text-white font-semibold transition-colors cursor-pointer"
                                        title="Tạo phòng Xem cùng nhau cho phim này"
                                    >
                                        <FaUsers className="transition-transform duration-300 group-hover:scale-110" />
                                        <span className="hidden sm:inline">Xem cùng nhau</span>
                                    </button>
                                )}
                            />
                        </div>

                        <button
                            type="button"
                            data-no-popunder="true"
                            onClick={onToggleLightsOff}
                            className={`group flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer ${
                                lightsOff ? 'text-amber-400 font-semibold' : ''
                            }`}
                            title="Bật/Tắt đèn rạp chiếu"
                        >
                            <FaLightbulb
                                className={`transition-all duration-300 group-hover:text-amber-400 group-hover:drop-shadow-[0_0_8px_rgba(251,191,36,0.8)] ${
                                    lightsOff
                                        ? 'text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                                        : ''
                                }`}
                            />
                            <span className="hidden sm:inline">
                                {lightsOff ? 'Bật đèn' : 'Tắt đèn'}
                            </span>
                        </button>

                        <button
                            type="button"
                            data-no-popunder="true"
                            onClick={onToggleTheaterMode}
                            className={`group flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer ${
                                theaterMode ? 'text-[#FF5500] font-semibold' : ''
                            }`}
                            title="Chế độ rạp phim"
                        >
                            {theaterMode ? (
                                <FaCompress className="transition-transform duration-300 group-hover:scale-110 text-[#FF5500]" />
                            ) : (
                                <FaExpand className="transition-transform duration-300 group-hover:scale-110" />
                            )}
                            <span className="hidden sm:inline">
                                {theaterMode ? 'Thu nhỏ' : 'Rạp phim'}
                            </span>
                        </button>

                        <button
                            type="button"
                            data-no-popunder="true"
                            onClick={onOpenReportModal}
                            className="group flex items-center gap-1.5 text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
                            title="Báo cáo lỗi phát video"
                        >
                            <FaExclamationTriangle className="transition-transform duration-300 group-hover:scale-110" />
                            <span className="hidden sm:inline">Báo lỗi</span>
                        </button>
                    </div>
                </div>

                {watchServerNotice && activeEpisodeServers.length > 1 && (
                    <p className="mt-3 text-[11px] text-slate-400 flex items-center space-x-1.5 px-3 sm:px-2">
                        <span className="text-[#FF5500] shrink-0">💡</span>
                        <span className="leading-snug">{watchServerNotice}</span>
                    </p>
                )}

                {/* Tablet (768-1023px) & Mobile & Desktop Theater Mode Episode Selector + Empty-State Retry */}
                {showBelowStagePanel && (
                    <section
                        data-no-popunder="true"
                        data-episode-selector="true"
                        className={`bg-[#13131A]/90 backdrop-blur-xl border border-white/[0.07] rounded-2xl p-4 sm:p-5 mt-4 mx-3 sm:mx-0 ${
                            showDesktopRightSidebar ? 'lg:hidden' : ''
                        }`}
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                            <div className="flex items-center gap-3">
                                <h3 className="text-base font-bold text-white">Chọn tập phim</h3>
                                <span className="bg-white/[0.05] text-slate-300 text-xs px-3 py-1 rounded-xl font-medium border border-white/[0.06]">
                                    {currentEpisodes.length} tập
                                </span>
                            </div>

                            {episodeRangeTabs.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2">
                                    {episodeRangeTabs.map((tab, idx) => {
                                        const isActiveTab = activeRangeIndex === idx
                                        return (
                                            <button
                                                key={tab.label}
                                                type="button"
                                                data-no-popunder="true"
                                                data-episode-selector="true"
                                                onClick={() => onSelectRangeIndex(idx)}
                                                className={
                                                    isActiveTab
                                                        ? 'bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white font-bold shadow-md rounded-xl px-3.5 py-1.5 text-xs transition-all cursor-pointer'
                                                        : 'bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 rounded-xl px-3.5 py-1.5 text-xs transition-all hover:-translate-y-0.5 cursor-pointer'
                                                }
                                            >
                                                Tập {tab.label}
                                            </button>
                                        )
                                    })}
                                </div>
                            )}
                        </div>

                        {renderServerSectionTabs(false)}
                        {renderAudioGroupTabs(false)}

                        {hasNoEpisodes ? (
                            renderEmptyStateBox()
                        ) : !isSingleMovie ? (
                            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12 gap-2.5 pt-2">
                                {visibleEpisodes.map((ep) => {
                                    const epSeason = getEpisodeSeason(ep)
                                    const isActive = showPlayer && isSameEpisode(activeEpisode, ep)
                                    const epKey = ep._id || `s${epSeason}-e${ep.number}`
                                    const epButtonLabel = hasMultipleSeasons
                                        ? `S${epSeason}·${ep.number}`
                                        : String(ep.number)
                                    return (
                                        <button
                                            key={epKey}
                                            type="button"
                                            data-no-popunder="true"
                                            data-episode-selector="true"
                                            onClick={() => {
                                                onPlayEpisode(ep)
                                            }}
                                            className={
                                                isActive
                                                    ? 'bg-gradient-to-r from-[#FF5500] to-[#E50914] text-white font-bold shadow-[0_4px_15px_rgba(255,85,0,0.5)] rounded-xl transition-all duration-200 active:scale-95 h-10 flex items-center justify-center text-sm cursor-pointer px-1'
                                                    : 'bg-[#1A1A24] hover:bg-[#252534] text-slate-300 hover:text-white rounded-xl transition-all duration-200 hover:-translate-y-0.5 active:scale-95 h-10 flex items-center justify-center font-medium text-sm cursor-pointer px-1'
                                            }
                                            title={
                                                hasMultipleSeasons
                                                    ? `Mùa ${epSeason} - ${ep.name || `Tập ${ep.number}`}`
                                                    : ep.name || `Tập ${ep.number}`
                                            }
                                        >
                                            {isActive && (
                                                <span
                                                    className="inline-flex items-end gap-[2px] h-3 mr-1"
                                                    aria-hidden="true"
                                                >
                                                    <span className="w-[2.5px] bg-white rounded-full eq-bar-1" />
                                                    <span className="w-[2.5px] bg-white rounded-full eq-bar-2" />
                                                    <span className="w-[2.5px] bg-white rounded-full eq-bar-3" />
                                                </span>
                                            )}
                                            <span className="truncate">{epButtonLabel}</span>
                                        </button>
                                    )
                                })}
                            </div>
                        ) : null}
                    </section>
                )}
            </div>
        </div>
    )
}

export default WatchStage
