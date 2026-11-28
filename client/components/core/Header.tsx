import React, { FunctionComponent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { useSelector } from 'react-redux'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { logout } from 'reducers/user'
import { ReduxState } from 'store'
import { useAppDispatch } from 'hooks'
import { useViewportMode } from 'hooks/useViewportMode'
import { avatarUrl, baseUrl, DEFAULT_AVATAR, sanitizeHttpUrl } from 'utils/index'
import api from 'utils/api'
import { useSiteConfig } from 'utils/SiteConfigContext'
import { getTaxonomy, getTaxonomySync, TAXONOMY_UPDATED_EVENT } from 'utils/taxonomyCache'
import { useMovieHover } from 'components/movie/MovieHoverContext'
import { cdnAssetUrl } from 'lib/cdn'
import { lockBodyScroll, unlockBodyScroll } from 'utils/scrollLock'
import Search from './Search'
import WatchTogetherPopover, { useWatchTogetherInvites } from 'components/watch/WatchTogetherPopover'
import {
    BellIcon,
    BookmarkIcon,
    CheckIcon,
    ChevronDownIcon,
    CompassIcon,
    CopyIcon,
    CrownIcon,
    DiceIcon,
    ExternalLinkIcon,
    FilmIcon,
    FlameIcon,
    GhostIcon,
    HeadphonesIcon,
    HeartIcon,
    HistoryIcon,
    IconProps,
    LayersIcon,
    LogOutIcon,
    MenuIcon,
    MeoPhimLogo,
    MessageSquareIcon,
    MoonIcon,
    SearchIcon,
    SettingsIcon,
    SlidersIcon,
    SmileIcon,
    SparklesIcon,
    SunIcon,
    TicketIcon,
    TvIcon,
    UserIcon,
    XIcon,
} from './Icons'

export interface TaxonomyLinkItem {
    label: string
    slug: string
}

export interface Tier2Category {
    id: string
    label: string
    href: string
    Icon: React.FC<IconProps>
    badge?: string
}

const resolveCategoryIcon = (idOrIcon?: string): React.FC<IconProps> => {
    const key = (idOrIcon || '').toLowerCase()
    if (key.includes('series') || key.includes('layers')) return LayersIcon
    if (key.includes('single') || key.includes('film')) return FilmIcon
    if (key.includes('chieurap') || key.includes('ticket')) return TicketIcon
    if (key.includes('anime') || key.includes('hoat-hinh') || key.includes('sparkles'))
        return SparklesIcon
    if (key.includes('action') || key.includes('hanh-dong') || key.includes('flame'))
        return FlameIcon
    if (key.includes('romance') || key.includes('tinh-cam') || key.includes('heart'))
        return HeartIcon
    if (key.includes('horror') || key.includes('kinh-di') || key.includes('ghost'))
        return GhostIcon
    if (key.includes('historical') || key.includes('co-trang') || key.includes('crown'))
        return CrownIcon
    if (key.includes('scifi') || key.includes('vien-tuong') || key.includes('compass'))
        return CompassIcon
    if (key.includes('comedy') || key.includes('hai-huoc') || key.includes('smile'))
        return SmileIcon
    if (key.includes('tv') || key.includes('show')) return TvIcon
    return FilmIcon
}

const Header: FunctionComponent = () => {
    const viewport = useViewportMode()
    const { config: siteConfig, eyeComfortMode, toggleEyeComfortMode } = useSiteConfig()
    const { closeImmediately: closeMovieHover } = useMovieHover()
    const userLogin = useSelector((state: ReduxState) => state.userLogin)
    const { userInfo } = userLogin
    const dispatch = useAppDispatch()
    const router = useRouter()

    const {
        invites: watchInvites,
        hasUnreadInvites,
        refreshInvites,
        dismissInvite,
        markInvitesSeen,
    } = useWatchTogetherInvites(userInfo)

    const [isScrolled, setIsScrolled] = useState(false)
    const [genres, setGenres] = useState<TaxonomyLinkItem[]>(() => getTaxonomySync().genres)
    const [countries, setCountries] = useState<TaxonomyLinkItem[]>(() => getTaxonomySync().countries)
    const [years, setYears] = useState<number[]>(() => getTaxonomySync().years)
    const [taxonomyCategories, setTaxonomyCategories] = useState<
        { id: string; label: string; href: string; icon?: string; badge?: string }[]
    >([])

    const tier2Categories = useMemo<Tier2Category[]>(() => {
        const rawSource =
            Array.isArray(siteConfig.header_categories) && siteConfig.header_categories.length > 0
                ? siteConfig.header_categories
                : taxonomyCategories
        if (rawSource.length > 0) {
            return rawSource
                .map((item, idx): Tier2Category | null => {
                    const safeHref = sanitizeHttpUrl(item.href, true)
                    if (!safeHref) return null
                    return {
                        id: item.id || `cat_${idx}`,
                        label: item.label,
                        href: safeHref,
                        Icon: resolveCategoryIcon(item.icon || item.id || safeHref),
                        badge: item.badge,
                    }
                })
                .filter((x): x is Tier2Category => Boolean(x))
        }
        const baseRoutes: Tier2Category[] = [
            {
                id: 'series',
                label: 'Phim Bộ',
                href: '/loc-phim?type=series',
                Icon: LayersIcon,
            },
            {
                id: 'single',
                label: 'Phim Lẻ',
                href: '/loc-phim?type=single',
                Icon: FilmIcon,
            },
            {
                id: 'chieurap',
                label: 'Chiếu Rạp',
                href: '/loc-phim?chieurap=1',
                Icon: TicketIcon,
                badge: 'HOT',
            },
        ]
        const dynamicGenres: Tier2Category[] = genres.slice(0, 8).map((g) => ({
            id: g.slug,
            label: g.label,
            href: `/loc-phim?genre=${encodeURIComponent(g.slug)}`,
            Icon: resolveCategoryIcon(g.slug),
        }))
        return [...baseRoutes, ...dynamicGenres]
    }, [siteConfig.header_categories, taxonomyCategories, genres])

    const [openDropdown, setOpenDropdown] = useState<'home' | 'notif' | 'tv' | 'user' | null>(null)
    const [taxonomyTab, setTaxonomyTab] = useState<'genre' | 'country' | 'year'>('genre')
    const [notifRead, setNotifRead] = useState(false)
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
    const [mobileSection, setMobileSection] = useState<'genre' | 'country' | 'year' | null>(null)
    const [copiedCode, setCopiedCode] = useState(false)
    const [sessionAccountCode, setSessionAccountCode] = useState<string>('')
    const [loadingRandom, setLoadingRandom] = useState(false)

    const navRef = useRef<HTMLElement>(null)
    const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const prevScrollYRef = useRef<number>(0)
    const taxonomyRequestedRef = useRef<boolean>(false)

    const pathname = router.pathname || ''
    const asPath = router.asPath || ''

    const isNonHeroPage =
        pathname.startsWith('/movie') ||
        pathname.startsWith('/xem-phim') ||
        pathname.startsWith('/loc-phim') ||
        pathname.startsWith('/profile') ||
        pathname.startsWith('/login') ||
        pathname.startsWith('/register') ||
        pathname.startsWith('/tai-khoan') ||
        pathname.startsWith('/tu-phim') ||
        pathname.startsWith('/actor')
    const isHeroRoute =
        pathname.startsWith('/phim') ||
        (!isNonHeroPage &&
        (pathname === '/' || pathname === '/phimhay' || pathname === '/page/[pageNumber]'))

    const hasAnnouncement = Boolean(
        siteConfig.header_announcement_enabled && siteConfig.header_announcement_text
    )
    const safeAnnouncementLink = useMemo(
        () => sanitizeHttpUrl(siteConfig.header_announcement_link, true),
        [siteConfig.header_announcement_link]
    )

    const [userNotifs, setUserNotifs] = useState<any[]>([])
    const [unreadNotifCount, setUnreadNotifCount] = useState<number>(0)
    const isLoggedIn = Boolean(userInfo)

    const fetchUserNotifs = useCallback(async () => {
        if (!isLoggedIn) return
        try {
            const res = await api.get('/api/users/notifications/')
            setUserNotifs(Array.isArray(res.data?.results) ? res.data.results : [])
            setUnreadNotifCount(Number(res.data?.unread_count) || 0)
        } catch {
            // Bell is non-critical: ignore network/auth errors silently.
        }
    }, [isLoggedIn])

    useEffect(() => {
        if (isLoggedIn) {
            fetchUserNotifs()
        } else {
            setUserNotifs([])
            setUnreadNotifCount(0)
        }
    }, [isLoggedIn, fetchUserNotifs])

    const handleMarkNotifRead = (id: string, actionUrl?: string) => {
        const target = userNotifs.find((n) => n._id === id)
        if (target && !target.is_read) {
            api.post(`/api/users/notifications/${encodeURIComponent(id)}/read/`).catch(() => {})
            setUserNotifs((prev) => prev.map((n) => (n._id === id ? { ...n, is_read: true } : n)))
            setUnreadNotifCount((prev) => Math.max(0, prev - 1))
        }
        const safeUrl = actionUrl ? sanitizeHttpUrl(actionUrl, true) : ''
        if (safeUrl) {
            setOpenDropdown(null)
            if (safeUrl.startsWith('/')) {
                router.push(safeUrl)
            } else {
                window.open(safeUrl, '_blank', 'noopener,noreferrer')
            }
        }
    }

    const handleMarkAllNotifsRead = () => {
        api.post('/api/users/notifications/read-all/').catch(() => {})
        setUserNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })))
        setUnreadNotifCount(0)
    }

    const showUnreadDot = hasAnnouncement && !notifRead
    const effectiveUnreadDot = showUnreadDot || hasUnreadInvites || unreadNotifCount > 0

    const resolvedAvatarSrc = useMemo(() => {
        const raw = userInfo?.avatar_url?.trim()
        if (!raw || /^(javascript|vbscript):/i.test(raw)) return DEFAULT_AVATAR
        const normalized = avatarUrl(raw)
        if (!normalized || normalized === '/images/logo.png') return DEFAULT_AVATAR
        if (
            normalized.startsWith('data:') &&
            !/^data:image\/(png|jpe?g|webp|gif|avif);/i.test(normalized)
        ) {
            return DEFAULT_AVATAR
        }
        return normalized
    }, [userInfo?.avatar_url])

    const displayAccountCode =
        sessionAccountCode ||
        ((userInfo as any)?.account_code &&
        !String((userInfo as any).account_code).toLowerCase().startsWith('admi#')
            ? (userInfo as any).account_code
            : '')

    useEffect(() => {
        return () => {
            if (copyTimerRef.current) {
                clearTimeout(copyTimerRef.current)
                copyTimerRef.current = null
            }
        }
    }, [])

    // Close movie hover portal immediately when Header dropdown or drawer opens
    useEffect(() => {
        if (openDropdown !== null || mobileDrawerOpen) {
            closeMovieHover()
        }
    }, [openDropdown, mobileDrawerOpen, closeMovieHover])

    // Reset unread badge if announcement text changes
    useEffect(() => {
        if (siteConfig.header_announcement_enabled && siteConfig.header_announcement_text) {
            setNotifRead(false)
        }
    }, [siteConfig.header_announcement_enabled, siteConfig.header_announcement_text])

    // Passive rAF scroll listener
    useEffect(() => {
        if (typeof window === 'undefined') return

        let rafId: number | null = null
        const initialY = Math.max(0, window.scrollY || window.pageYOffset || 0)
        prevScrollYRef.current = initialY

        const evaluateScroll = () => {
            rafId = null
            const currentScrollY = Math.max(0, window.scrollY || window.pageYOffset || 0)
            const nextScrolled = currentScrollY > 12
            setIsScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled))
            prevScrollYRef.current = currentScrollY
        }

        const scheduleEvaluate = () => {
            if (rafId !== null) return
            rafId = window.requestAnimationFrame(evaluateScroll)
        }

        evaluateScroll()
        window.addEventListener('scroll', scheduleEvaluate, { passive: true })
        return () => {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId)
            }
            window.removeEventListener('scroll', scheduleEvaluate)
        }
    }, [asPath])

    // Close overlays on route navigation
    useEffect(() => {
        setMobileDrawerOpen(false)
        setOpenDropdown(null)
    }, [asPath])

    // Lock body scroll when Mobile Drawer is open (Reference Counted)
    useEffect(() => {
        if (!mobileDrawerOpen) return
        lockBodyScroll()
        return () => {
            unlockBodyScroll()
        }
    }, [mobileDrawerOpen])

    // Close dropdowns / drawer on Escape key & click outside
    useEffect(() => {
        if (!openDropdown && !mobileDrawerOpen) return

        const handleKeyDown = (e: KeyboardEvent) => {
            const keyCode = e.keyCode || (e as any).which || 0
            if (e.key === 'Escape' || keyCode === 10009 || keyCode === 461) {
                setOpenDropdown(null)
                setMobileDrawerOpen(false)
            }
        }

        const handleOutside = (e: Event) => {
            if (navRef.current && !navRef.current.contains(e.target as Node)) {
                setOpenDropdown(null)
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        if (openDropdown) {
            document.addEventListener('pointerdown', handleOutside)
        }
        return () => {
            window.removeEventListener('keydown', handleKeyDown)
            if (openDropdown) {
                document.removeEventListener('pointerdown', handleOutside)
            }
        }
    }, [openDropdown, mobileDrawerOpen])

    // Hydrate taxonomy from shared RAM cache
    useEffect(() => {
        if (!viewport.mounted || taxonomyRequestedRef.current) return

        taxonomyRequestedRef.current = true
        let isMounted = true
        getTaxonomy()
            .then((data) => {
                if (!isMounted || !data) return
                if (data.genres?.length) setGenres(data.genres)
                if (data.countries?.length) setCountries(data.countries)
                if (data.years?.length) setYears(data.years)
                if (Array.isArray(data.header_categories) && data.header_categories.length > 0) {
                    setTaxonomyCategories(data.header_categories)
                }
            })
            .catch(() => {})
        return () => {
            isMounted = false
        }
    }, [viewport.mounted])

    // Re-sync immediately when taxonomy is updated
    useEffect(() => {
        if (typeof window === 'undefined') return
        let isMounted = true
        const handleTaxonomyUpdated = () => {
            getTaxonomy(true)
                .then((data) => {
                    if (!isMounted || !data) return
                    if (data.genres?.length) setGenres(data.genres)
                    if (data.countries?.length) setCountries(data.countries)
                    if (data.years?.length) setYears(data.years)
                    if (Array.isArray(data.header_categories) && data.header_categories.length > 0) {
                        setTaxonomyCategories(data.header_categories)
                    }
                })
                .catch(() => {})
        }
        window.addEventListener(TAXONOMY_UPDATED_EVENT, handleTaxonomyUpdated)
        return () => {
            isMounted = false
            window.removeEventListener(TAXONOMY_UPDATED_EVENT, handleTaxonomyUpdated)
        }
    }, [])

    // Verify user session & sync account_code
    useEffect(() => {
        if (!userInfo?.token) {
            setSessionAccountCode('')
            return
        }
        const controller = new AbortController()
        fetch(`${baseUrl}/api/users/session/`, {
            headers: { Authorization: `Bearer ${userInfo.token}` },
            credentials: 'include',
            signal: controller.signal,
        })
            .then(async (res) => {
                if (controller.signal.aborted) return
                if (res.status === 401) {
                    dispatch(logout())
                    setSessionAccountCode('')
                    try {
                        localStorage.removeItem('userInfo')
                        localStorage.removeItem('token')
                    } catch (e) {}
                    return
                }
                if (res.ok) {
                    const data = await res.json()
                    if (controller.signal.aborted) return
                    if (data?.account_code) {
                        setSessionAccountCode(data.account_code)
                        try {
                            const raw = localStorage.getItem('userInfo')
                            if (raw) {
                                const parsed = JSON.parse(raw)
                                if (parsed && parsed.account_code !== data.account_code) {
                                    parsed.account_code = data.account_code
                                    localStorage.setItem('userInfo', JSON.stringify(parsed))
                                }
                            }
                        } catch (e) {}
                    }
                }
            })
            .catch(() => {})
        return () => {
            controller.abort()
        }
    }, [userInfo?.token, dispatch])

    const handleRandomMovie = useCallback(async () => {
        setLoadingRandom(true)
        setOpenDropdown(null)
        setMobileDrawerOpen(false)
        try {
            const res = await fetch(`${baseUrl}/api/movies/random/`)
            if (res.ok) {
                const data = await res.json()
                if (data?._id) {
                    router.push(`/phim/${encodeURIComponent(String(data.slug || data._id))}`)
                }
            }
        } catch (e) {
            console.error('Random movie error:', e)
        } finally {
            setLoadingRandom(false)
        }
    }, [router])

    const logoutHandler = useCallback(async () => {
        setOpenDropdown(null)
        setMobileDrawerOpen(false)
        try {
            await fetch(`${baseUrl}/api/users/logout/`, {
                method: 'POST',
                credentials: 'include',
                headers: userInfo?.token ? { Authorization: `Bearer ${userInfo.token}` } : {},
            })
        } catch (err) {
            // ignore
        }
        try {
            localStorage.removeItem('userInfo')
            localStorage.removeItem('token')
        } catch (e) {}
        setSessionAccountCode('')
        dispatch(logout())
        router.push('/phimhay')
    }, [dispatch, router, userInfo?.token])

    const openSupportChat = useCallback(() => {
        setOpenDropdown(null)
        setMobileDrawerOpen(false)
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('open-chat-widget', { detail: { tab: 'work' } }))
        }
    }, [])

    const handleCopyAccountCode = useCallback(async () => {
        if (!displayAccountCode) return
        let copied = false
        try {
            if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(displayAccountCode)
                copied = true
            }
        } catch {
            copied = false
        }

        if (!copied && typeof document !== 'undefined') {
            try {
                const textarea = document.createElement('textarea')
                textarea.value = displayAccountCode
                textarea.setAttribute('readonly', '')
                textarea.style.position = 'fixed'
                textarea.style.top = '-9999px'
                textarea.style.left = '-9999px'
                textarea.style.opacity = '0'
                document.body.appendChild(textarea)
                textarea.focus()
                textarea.select()
                copied = document.execCommand('copy')
                document.body.removeChild(textarea)
            } catch {
                copied = false
            }
        }

        if (!copied) return

        if (copyTimerRef.current) {
            clearTimeout(copyTimerRef.current)
        }
        setCopiedCode(true)
        copyTimerRef.current = setTimeout(() => {
            copyTimerRef.current = null
            setCopiedCode(false)
        }, 2000)
    }, [displayAccountCode])

    const activeTier2Id = useMemo(() => {
        if (pathname !== '/loc-phim') return null
        const queryIndex = asPath.indexOf('?')
        if (queryIndex === -1) return null
        const params = new URLSearchParams(asPath.slice(queryIndex + 1))
        const type = params.get('type')
        const chieurap = params.get('chieurap')
        const genre = (params.get('genre') || '').toLowerCase()

        if (chieurap === '1' || chieurap === 'true') return 'chieurap'
        if (type === 'series') return 'series'
        if (type === 'single') return 'single'
        if (type === 'tvshows') return 'tvshows'
        if (genre === 'hoat-hinh' || genre === 'anime' || genre === 'hoạt hình') return 'anime'
        if (genre === 'hanh-dong' || genre === 'hành động') return 'action'
        if (genre === 'tinh-cam' || genre === 'tình cảm') return 'romance'
        if (genre === 'kinh-di' || genre === 'kinh dị') return 'horror'
        if (genre === 'co-trang' || genre === 'cổ trang') return 'historical'
        if (genre === 'vien-tuong' || genre === 'viễn tưởng') return 'scifi'
        if (genre === 'hai-huoc' || genre === 'hài hước') return 'comedy'
        return null
    }, [pathname, asPath])

    const isHomeActive =
        pathname === '/' || pathname === '/phimhay' || pathname === '/page/[pageNumber]'
    const isDiscoverActive = pathname === '/loc-phim'
    const isAtTop = isHeroRoute && !isScrolled

    // SSR-safe placeholder shell
    if (!viewport.mounted) {
        return (
            <header
                ref={navRef}
                style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
                className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/75 via-black/35 to-transparent"
            >
                {/* Mobile / Tablet SSR Shell (< 1024px) */}
                <div className="lg:hidden h-[60px] w-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-6">
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <div className="w-9 h-9 rounded-full bg-white/[0.08] border border-white/10 text-white flex items-center justify-center shrink-0">
                            <MenuIcon size={18} />
                        </div>
                        <Link href="/phimhay">
                            <a className="flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9A3C] rounded-lg">
                                <MeoPhimLogo size="md" />
                            </a>
                        </Link>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <div className="w-9 h-9 rounded-full hover:bg-white/10 text-white/90 flex items-center justify-center shrink-0">
                            <SearchIcon size={18} />
                        </div>
                        <div className="w-9 h-9 rounded-full hover:bg-white/10 text-white/90 flex items-center justify-center shrink-0">
                            <BellIcon size={18} />
                        </div>
                        <div className="w-8 h-8 rounded-full ring-2 ring-white/20 bg-[#181A20] flex items-center justify-center text-white/60 shrink-0">
                            <UserIcon size={15} />
                        </div>
                    </div>
                </div>

                {/* Desktop SSR Shell (>= 1024px) */}
                <div className="hidden lg:flex h-[60px] w-full max-w-[1640px] mx-auto px-6 lg:px-12 items-center justify-between gap-6">
                    <div className="flex items-center gap-8">
                        <Link href="/phimhay">
                            <a className="flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9A3C] rounded-lg">
                                <MeoPhimLogo size="md" />
                            </a>
                        </Link>
                        <nav className="flex items-center gap-6 text-sm font-semibold text-white/80">
                            <Link href="/phimhay"><a className="hover:text-white transition-colors">Trang chủ</a></Link>
                            <Link href="/loc-phim"><a className="hover:text-white transition-colors">Khám phá</a></Link>
                            <Link href="/loc-phim?type=series"><a className="hover:text-white transition-colors">Phim bộ</a></Link>
                            <Link href="/loc-phim?type=single"><a className="hover:text-white transition-colors">Phim lẻ</a></Link>
                            <Link href="/loc-phim?chieurap=1"><a className="hover:text-white transition-colors">Chiếu rạp</a></Link>
                        </nav>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full hover:bg-white/10 text-white/90 flex items-center justify-center">
                            <SearchIcon size={18} />
                        </div>
                        <div className="w-9 h-9 rounded-full hover:bg-white/10 text-white/90 flex items-center justify-center">
                            <BellIcon size={18} />
                        </div>
                        <Link href="/profile?tab=vip">
                            <a className="rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-white flex items-center gap-1.5">
                                <CrownIcon size={14} className="text-[#F59E0B]" />
                                <span>Mua gói</span>
                            </a>
                        </Link>
                        <div className="w-9 h-9 rounded-full ring-2 ring-white/20 bg-[#181A20] flex items-center justify-center text-white/60">
                            <UserIcon size={16} />
                        </div>
                    </div>
                </div>
            </header>
        )
    }

    return (
        <>
            {/* Unified Fixed Glassmorphism Header (Single Bar: 60px, z-50) */}
            <header
                ref={navRef}
                style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
                className={`fixed top-0 left-0 right-0 z-50 pointer-events-none transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isAtTop
                        ? 'bg-gradient-to-b from-black/75 via-black/35 to-transparent'
                        : 'bg-transparent'
                }`}
            >
                {/* Synchronized Frosted Glass Backdrop */}
                <div
                    aria-hidden="true"
                    style={
                        !isAtTop
                            ? { backgroundColor: 'rgba(13, 16, 23, 0.95)' }
                            : undefined
                    }
                    className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-[calc(60px+env(safe-area-inset-top,0px))] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isAtTop
                            ? 'opacity-0'
                            : 'opacity-100 translate-y-0 backdrop-blur-2xl border-b border-[var(--border-subtle,rgba(255,255,255,0.06))] shadow-[0_8px_32px_rgba(0,0,0,0.35)]'
                    }`}
                />

                {/* Main Navbar Bar (h-[60px], z-50) */}
                <div className="relative z-50 h-[60px] w-full max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between gap-4 sm:gap-6 pointer-events-auto">
                    {/* Left: Mobile/Tablet Hamburger + MeoPhim Logo + Desktop Navigation */}
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
                        {/* Hamburger Button (lg:hidden) */}
                        <button
                            type="button"
                            onClick={() => setMobileDrawerOpen(true)}
                            aria-label="Mở menu điều hướng"
                            className="lg:hidden relative w-9 h-9 rounded-full bg-white/[0.08] hover:bg-white/15 border border-white/10 text-white flex items-center justify-center shrink-0 transition-colors active:scale-95 touch-manipulation cursor-pointer focus-visible:ring-2 focus-visible:ring-[#FF9A3C]"
                        >
                            <MenuIcon size={18} />
                        </button>

                        {/* MeoPhim Logo */}
                        <Link href="/phimhay">
                            <a className="flex items-center shrink-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9A3C] rounded-lg">
                                <MeoPhimLogo size="md" />
                            </a>
                        </Link>

                        {/* Desktop Navigation (hidden lg:flex) */}
                        <nav
                            aria-label="Điều hướng chính"
                            className="hidden lg:flex items-center gap-5 ml-6 xl:ml-8"
                        >
                            {/* 1. Trang chủ + Mega dropdown Menu */}
                            <div
                                className="relative flex items-center gap-5"
                                onMouseLeave={() =>
                                    setOpenDropdown((prev) => (prev === 'home' ? null : prev))
                                }
                            >
                                <div
                                    className="flex items-center gap-1"
                                    onMouseEnter={() => setOpenDropdown('home')}
                                >
                                    <Link href="/phimhay">
                                        <a
                                            className={`text-sm transition-colors whitespace-nowrap py-1 ${
                                                isHomeActive
                                                    ? 'text-white font-bold'
                                                    : 'text-white/80 font-medium hover:text-white'
                                            }`}
                                        >
                                            Trang chủ
                                        </a>
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setOpenDropdown(openDropdown === 'home' ? null : 'home')
                                        }
                                        aria-label="Mở menu danh mục"
                                        aria-expanded={openDropdown === 'home'}
                                        aria-haspopup="true"
                                        className="p-0.5 text-white/75 hover:text-white transition-colors cursor-pointer"
                                    >
                                        <ChevronDownIcon
                                            size={14}
                                            className={`transition-transform duration-200 ${
                                                openDropdown === 'home'
                                                    ? 'rotate-180 text-[var(--accent,#FF5500)]'
                                                    : ''
                                            }`}
                                        />
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    onMouseEnter={() => {
                                        setTaxonomyTab('genre')
                                        setOpenDropdown('home')
                                    }}
                                    onClick={() => {
                                        if (openDropdown === 'home' && taxonomyTab === 'genre') {
                                            setOpenDropdown(null)
                                        } else {
                                            setTaxonomyTab('genre')
                                            setOpenDropdown('home')
                                        }
                                    }}
                                    className={`inline-flex items-center gap-1 text-sm transition-colors whitespace-nowrap py-1 cursor-pointer ${
                                        openDropdown === 'home' && taxonomyTab === 'genre'
                                            ? 'text-white font-semibold'
                                            : 'text-white/80 font-medium hover:text-white'
                                    }`}
                                >
                                    <span>Thể loại</span>
                                    <ChevronDownIcon
                                        size={13}
                                        className={`transition-transform duration-200 ${
                                            openDropdown === 'home' && taxonomyTab === 'genre'
                                                ? 'rotate-180 text-[var(--accent,#FF5500)]'
                                                : 'text-white/60'
                                        }`}
                                    />
                                </button>

                                <button
                                    type="button"
                                    onMouseEnter={() => {
                                        setTaxonomyTab('country')
                                        setOpenDropdown('home')
                                    }}
                                    onClick={() => {
                                        if (openDropdown === 'home' && taxonomyTab === 'country') {
                                            setOpenDropdown(null)
                                        } else {
                                            setTaxonomyTab('country')
                                            setOpenDropdown('home')
                                        }
                                    }}
                                    className={`inline-flex items-center gap-1 text-sm transition-colors whitespace-nowrap py-1 cursor-pointer ${
                                        openDropdown === 'home' && taxonomyTab === 'country'
                                            ? 'text-white font-semibold'
                                            : 'text-white/80 font-medium hover:text-white'
                                    }`}
                                >
                                    <span>Quốc gia</span>
                                    <ChevronDownIcon
                                        size={13}
                                        className={`transition-transform duration-200 ${
                                            openDropdown === 'home' && taxonomyTab === 'country'
                                                ? 'rotate-180 text-[var(--accent,#FF5500)]'
                                                : 'text-white/60'
                                        }`}
                                    />
                                </button>

                                {openDropdown === 'home' && (
                                    <div className="absolute left-0 top-full pt-3 z-[70]">
                                        <div className="w-[560px] max-w-[calc(100vw-48px)] p-4 rounded-2xl bg-[var(--bg-surface,#161822)] border border-[var(--border-subtle,rgba(255,255,255,0.15))] shadow-[0_24px_64px_rgba(0,0,0,0.85)] animate-fadeIn">
                                            {/* Tabs + Quick Actions */}
                                            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-white/[0.08]">
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setTaxonomyTab('genre')}
                                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                                            taxonomyTab === 'genre'
                                                                ? 'bg-gradient-to-r from-[#FF5500] to-[#FF7315] text-white shadow-[0_4px_14px_rgba(255,85,0,0.35)]'
                                                                : 'bg-white/[0.05] text-white/75 hover:text-white hover:bg-white/10'
                                                        }`}
                                                    >
                                                        Thể loại ({genres.length})
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setTaxonomyTab('country')}
                                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                                            taxonomyTab === 'country'
                                                                ? 'bg-gradient-to-r from-[#FF5500] to-[#FF7315] text-white shadow-[0_4px_14px_rgba(255,85,0,0.35)]'
                                                                : 'bg-white/[0.05] text-white/75 hover:text-white hover:bg-white/10'
                                                        }`}
                                                    >
                                                        Quốc gia ({countries.length})
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setTaxonomyTab('year')}
                                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                                            taxonomyTab === 'year'
                                                                ? 'bg-gradient-to-r from-[#FF5500] to-[#FF7315] text-white shadow-[0_4px_14px_rgba(255,85,0,0.35)]'
                                                                : 'bg-white/[0.05] text-white/75 hover:text-white hover:bg-white/10'
                                                        }`}
                                                    >
                                                        Năm phát hành
                                                    </button>
                                                </div>

                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={handleRandomMovie}
                                                        disabled={loadingRandom}
                                                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 text-xs font-semibold text-[#FF5500] transition active:scale-95 disabled:opacity-60 cursor-pointer"
                                                    >
                                                        <DiceIcon
                                                            size={14}
                                                            className={loadingRandom ? 'animate-spin' : ''}
                                                        />
                                                        <span>Phim ngẫu nhiên</span>
                                                    </button>
                                                    <Link href="/tu-phim">
                                                        <a
                                                            onClick={() => setOpenDropdown(null)}
                                                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 text-xs font-semibold text-white transition active:scale-95"
                                                        >
                                                            <BookmarkIcon
                                                                size={13}
                                                                className="text-[#FF5500]"
                                                            />
                                                            <span>Tủ phim</span>
                                                        </a>
                                                    </Link>
                                                </div>
                                            </div>

                                            {/* Taxonomy Grid */}
                                            {taxonomyTab === 'genre' && (
                                                <div className="grid grid-cols-3 gap-1.5 max-h-72 overflow-y-auto pr-1">
                                                    {genres.map((g) => (
                                                        <Link
                                                            key={g.slug}
                                                            href={`/loc-phim?genre=${encodeURIComponent(g.slug)}`}
                                                        >
                                                            <a
                                                                onClick={() => setOpenDropdown(null)}
                                                                className="px-3 py-2 rounded-xl text-xs font-medium text-white/75 hover:text-white hover:bg-white/[0.07] transition-colors truncate"
                                                            >
                                                                {g.label}
                                                            </a>
                                                        </Link>
                                                    ))}
                                                </div>
                                            )}

                                            {taxonomyTab === 'country' && (
                                                <div className="grid grid-cols-3 gap-1.5 max-h-72 overflow-y-auto pr-1">
                                                    {countries.map((c) => (
                                                        <Link
                                                            key={c.slug}
                                                            href={`/loc-phim?country=${encodeURIComponent(c.slug)}`}
                                                        >
                                                            <a
                                                                onClick={() => setOpenDropdown(null)}
                                                                className="px-3 py-2 rounded-xl text-xs font-medium text-white/75 hover:text-white hover:bg-white/[0.07] transition-colors truncate"
                                                            >
                                                                {c.label}
                                                            </a>
                                                        </Link>
                                                    ))}
                                                </div>
                                            )}

                                            {taxonomyTab === 'year' && (
                                                <div className="grid grid-cols-4 gap-2">
                                                    {years.map((y) => (
                                                        <Link key={y} href={`/loc-phim?year=${y}`}>
                                                            <a
                                                                onClick={() => setOpenDropdown(null)}
                                                                className="px-3 py-2 rounded-xl text-xs text-center font-semibold text-white/75 hover:text-white hover:bg-white/[0.07] transition-colors"
                                                            >
                                                                {y}
                                                            </a>
                                                        </Link>
                                                    ))}
                                                    <Link href="/loc-phim?year=before_2020">
                                                        <a
                                                            onClick={() => setOpenDropdown(null)}
                                                            className="col-span-4 px-3 py-2 rounded-xl text-xs text-center text-[#FF5500] font-semibold hover:bg-white/[0.06] border border-white/[0.08] transition-colors"
                                                        >
                                                            Trước 2020
                                                        </a>
                                                    </Link>
                                                </div>
                                            )}

                                            {/* Footer Controls */}
                                            <div className="mt-3.5 pt-3 border-t border-white/[0.08] flex items-center justify-between">
                                                <button
                                                    type="button"
                                                    onClick={toggleEyeComfortMode}
                                                    className="flex items-center gap-1.5 text-xs font-medium text-white/60 hover:text-white transition-colors cursor-pointer"
                                                >
                                                    {eyeComfortMode ? (
                                                        <>
                                                            <SunIcon size={14} className="text-[#FF5500]" />
                                                            <span>Chế độ Dịu mắt: Đang bật</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <MoonIcon size={14} className="text-white/60" />
                                                            <span>Bật chế độ Dịu mắt</span>
                                                        </>
                                                    )}
                                                </button>

                                                <Link href="/loc-phim">
                                                    <a
                                                        onClick={() => setOpenDropdown(null)}
                                                        className="flex items-center gap-1.5 text-xs font-semibold text-[#FF5500] hover:text-[#FF7315] hover:underline transition-colors"
                                                    >
                                                        <SlidersIcon size={13} />
                                                        <span>Bộ lọc nâng cao →</span>
                                                    </a>
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 2. Phim Bộ */}
                            <Link href="/loc-phim?type=series">
                                <a
                                    className={`text-sm transition-colors whitespace-nowrap py-1 ${
                                        activeTier2Id === 'series'
                                            ? 'text-white font-bold'
                                            : 'text-white/80 font-medium hover:text-white'
                                    }`}
                                >
                                    Phim Bộ
                                </a>
                            </Link>

                            {/* 3. Phim Lẻ */}
                            <Link href="/loc-phim?type=single">
                                <a
                                    className={`text-sm transition-colors whitespace-nowrap py-1 ${
                                        activeTier2Id === 'single'
                                            ? 'text-white font-bold'
                                            : 'text-white/80 font-medium hover:text-white'
                                    }`}
                                >
                                    Phim Lẻ
                                </a>
                            </Link>

                            {/* 4. Khám phá */}
                            <Link href="/loc-phim?sort=views">
                                <a
                                    className={`inline-flex items-center gap-1.5 text-sm transition-colors whitespace-nowrap py-1 ${
                                        isDiscoverActive && activeTier2Id !== 'series' && activeTier2Id !== 'single'
                                            ? 'text-white font-bold'
                                            : 'text-white/80 font-medium hover:text-white'
                                    }`}
                                >
                                    <span>Khám phá</span>
                                    <FlameIcon size={14} className="text-[var(--accent,#FF5500)]" />
                                </a>
                            </Link>
                        </nav>
                    </div>

                    {/* Right: Search, Bell, Watch Together, VIP (Mua gói), Auth */}
                    <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-3 shrink-0">
                        {/* Search Button */}
                        <Search />

                        {/* Notification Bell */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => {
                                    const nextOpen = openDropdown === 'notif' ? null : 'notif'
                                    setOpenDropdown(nextOpen)
                                    if (nextOpen === 'notif') {
                                        setNotifRead(true)
                                        markInvitesSeen()
                                        refreshInvites()
                                        fetchUserNotifs()
                                    }
                                }}
                                aria-label="Thông báo"
                                aria-expanded={openDropdown === 'notif'}
                                aria-haspopup="true"
                                title="Thông báo & Sự kiện"
                                className="w-9 h-9 rounded-full hover:bg-white/10 text-white/90 hover:text-white relative flex items-center justify-center transition-colors active:scale-95 touch-manipulation cursor-pointer"
                            >
                                <BellIcon size={18} />
                                {effectiveUnreadDot && (
                                    <span className="w-2 h-2 rounded-full bg-[#E50914] absolute top-2 right-2 ring-2 ring-[#0D0E12]" />
                                )}
                            </button>

                            {openDropdown === 'notif' && (
                                <div
                                    style={{ top: 'calc(64px + env(safe-area-inset-top, 0px))' }}
                                    className="fixed inset-x-4 sm:inset-x-auto sm:right-0 sm:absolute sm:top-full sm:mt-2.5 sm:w-80 rounded-2xl bg-[var(--bg-surface,#161822)] border border-[var(--border-subtle,rgba(255,255,255,0.15))] shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-4 z-[70] text-xs animate-fadeIn"
                                >
                                    <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-white/[0.08]">
                                        <span className="font-bold text-white text-sm">Thông báo</span>
                                        {(hasAnnouncement || watchInvites.length > 0) && (
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E50914]/20 text-[#FF5500] uppercase tracking-wide">
                                                Mới
                                            </span>
                                        )}
                                    </div>

                                    {watchInvites.length > 0 && (
                                        <div className="mb-3 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[11px] font-semibold text-emerald-400">
                                                    Lời mời Xem cùng nhau ({watchInvites.length})
                                                </span>
                                            </div>
                                            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-0.5">
                                                {watchInvites.map((inv) => (
                                                    <div
                                                        key={inv.id}
                                                        className="p-2.5 rounded-xl bg-white/[0.05] border border-white/[0.08] space-y-1.5"
                                                    >
                                                        <p className="text-white leading-snug">
                                                            <span className="font-semibold">{inv.from_username}</span>{' '}
                                                            <span className="text-white/65">mời bạn vào phòng</span>{' '}
                                                            <span className="font-mono font-bold text-[#FF5500]">
                                                                {inv.room_code}
                                                            </span>
                                                        </p>
                                                        {inv.movie_title && (
                                                            <p className="text-[11px] text-white/60 truncate">
                                                                Phim: {inv.movie_title}
                                                            </p>
                                                        )}
                                                        {inv.message && (
                                                            <p className="text-[11px] text-white/50 italic truncate">
                                                                &ldquo;{inv.message}&rdquo;
                                                            </p>
                                                        )}
                                                        <div className="flex items-center gap-1.5 pt-0.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setOpenDropdown(null)
                                                                    router.push(
                                                                        `/watch-together/${encodeURIComponent(inv.room_code)}`
                                                                    )
                                                                }}
                                                                className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#FF5500] hover:bg-[#FF6A1A] text-white font-semibold text-[11px] transition cursor-pointer"
                                                            >
                                                                Vào phòng
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => dismissInvite(inv.id)}
                                                                className="py-1.5 px-2.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-white/75 hover:text-white text-[11px] transition cursor-pointer"
                                                            >
                                                                Xóa
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {userNotifs.length > 0 && (
                                        <div className="mb-3 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[11px] font-semibold text-cyan-400">
                                                    Thông báo hệ thống ({userNotifs.length})
                                                </span>
                                                {unreadNotifCount > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={handleMarkAllNotifsRead}
                                                        className="text-[10px] text-white/50 hover:text-white transition cursor-pointer"
                                                    >
                                                        Đọc tất cả
                                                    </button>
                                                )}
                                            </div>
                                            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-0.5">
                                                {userNotifs.map((n) => (
                                                    <div
                                                        key={n._id}
                                                        onClick={() => handleMarkNotifRead(n._id, n.action_url)}
                                                        className={`p-2.5 rounded-xl border transition cursor-pointer ${
                                                            n.is_read
                                                                ? 'bg-white/[0.03] border-white/[0.06] text-white/60'
                                                                : 'bg-white/[0.08] border-cyan-500/30 text-white'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between gap-1.5 mb-1">
                                                            <span className="font-semibold truncate text-[11px] text-white">
                                                                {n.title}
                                                            </span>
                                                            <span
                                                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0 ${
                                                                    n.type === 'urgent'
                                                                        ? 'bg-rose-500/20 text-rose-400'
                                                                        : n.type === 'warning'
                                                                        ? 'bg-amber-500/20 text-amber-400'
                                                                        : 'bg-cyan-500/20 text-cyan-400'
                                                                }`}
                                                            >
                                                                {n.type === 'urgent' ? 'Khẩn' : n.type === 'warning' ? 'Lưu ý' : 'Tin'}
                                                            </span>
                                                        </div>
                                                        <p className="text-[11px] line-clamp-2 leading-snug text-white/70">
                                                            {n.content}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {hasAnnouncement ? (
                                        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white/80 mb-3 leading-relaxed">
                                            <p className="text-white font-medium">
                                                {siteConfig.header_announcement_text}
                                            </p>
                                            {safeAnnouncementLink && (
                                                <a
                                                    href={safeAnnouncementLink}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1.5 text-[#FF5500] hover:text-[#FF7315] font-semibold mt-2 hover:underline transition-colors"
                                                >
                                                    <span>Xem chi tiết</span>
                                                    <ExternalLinkIcon size={12} />
                                                </a>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.06] text-white/75 mb-3 leading-relaxed">
                                            Kho phim 4K &amp; Phim Bộ Châu Á đang được cập nhật liên tục mỗi ngày
                                            trên <span className="text-white font-semibold">MeoPhim</span>.
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        onClick={handleRandomMovie}
                                        disabled={loadingRandom}
                                        className="w-full py-2.5 px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.10] text-white font-semibold flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                                    >
                                        <DiceIcon
                                            size={15}
                                            className={`text-[#FF5500] ${loadingRandom ? 'animate-spin' : ''}`}
                                        />
                                        <span>Phim ngẫu nhiên</span>
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Watch Together Popover */}
                        <div className="relative">
                            <WatchTogetherPopover
                                isOpen={openDropdown === 'tv'}
                                onToggle={() => setOpenDropdown(openDropdown === 'tv' ? null : 'tv')}
                                onClose={() => setOpenDropdown(null)}
                                userInfo={userInfo}
                                externalInvitesCount={watchInvites.length}
                                renderTrigger={({ onClick, hasGreenDot, isOpen: popoverOpen }) => (
                                    <button
                                        type="button"
                                        onClick={onClick}
                                        aria-label="Xem cùng nhau"
                                        aria-expanded={popoverOpen}
                                        aria-haspopup="true"
                                        title="Xem cùng nhau"
                                        className="hidden lg:flex w-9 h-9 rounded-full hover:bg-white/10 text-white/90 hover:text-white relative items-center justify-center transition-colors active:scale-95 touch-manipulation cursor-pointer"
                                    >
                                        <TvIcon size={18} />
                                        {hasGreenDot && (
                                            <span
                                                aria-hidden="true"
                                                className="w-2 h-2 rounded-full bg-emerald-400 absolute top-2 right-2 ring-2 ring-[#0D0E12]"
                                            />
                                        )}
                                    </button>
                                )}
                            />
                        </div>

                        {/* Mua gói VIP (Desktop only: hidden lg:flex) */}
                        <div className="hidden lg:flex items-center">
                            <Link href="/profile?tab=vip">
                                <motion.a
                                    whileTap={{ scale: 0.95 }}
                                    className={`rounded-full bg-white/10 hover:bg-white/20 ${
                                        isAtTop ? 'backdrop-blur-md' : ''
                                    } border border-white/15 px-4 py-1.5 text-sm font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
                                >
                                    <CrownIcon size={15} className="text-[#F59E0B] shrink-0" />
                                    <span>Mua gói</span>
                                </motion.a>
                            </Link>
                        </div>

                        {/* User Avatar / Auth */}
                        <div className="flex items-center relative shrink-0">
                            {userInfo ? (
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                                                setMobileDrawerOpen(true)
                                            } else {
                                                setOpenDropdown(openDropdown === 'user' ? null : 'user')
                                            }
                                        }}
                                        aria-label="Tài khoản cá nhân"
                                        aria-expanded={openDropdown === 'user'}
                                        aria-haspopup="true"
                                        title="Tài khoản cá nhân"
                                        className="flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9A3C] rounded-full active:scale-95 transition-transform cursor-pointer"
                                    >
                                        <img
                                            src={resolvedAvatarSrc}
                                            alt={userInfo.name}
                                            referrerPolicy="no-referrer"
                                            loading="lazy"
                                            decoding="async"
                                            className="w-8 h-8 lg:w-9 lg:h-9 rounded-full ring-2 ring-white/20 hover:ring-[#FF5500] object-cover bg-[#181A20] transition-all"
                                            onError={(e) => {
                                                const img = e.currentTarget
                                                img.onerror = null
                                                img.src = cdnAssetUrl('/branding/meo-avatar.webp')
                                            }}
                                        />
                                    </button>

                                    {/* Desktop User Dropdown Menu (>= 1024px) */}
                                    {openDropdown === 'user' && (
                                        <div className="hidden lg:block absolute right-0 top-full mt-2.5 w-80 rounded-2xl bg-[var(--bg-surface,#161822)] border border-[var(--border-subtle,rgba(255,255,255,0.15))] shadow-[0_24px_64px_rgba(0,0,0,0.85)] p-3 z-[70] text-xs animate-fadeIn">
                                            <div className="px-3.5 py-3 bg-white/[0.04] rounded-xl mb-2 flex items-center gap-3 border border-white/[0.06]">
                                                <img
                                                    src={resolvedAvatarSrc}
                                                    alt={userInfo.name}
                                                    referrerPolicy="no-referrer"
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="w-11 h-11 rounded-full ring-2 ring-[#FF5500]/70 object-cover shrink-0 bg-[#0D0E12]"
                                                    onError={(e) => {
                                                        const img = e.currentTarget
                                                        img.onerror = null
                                                        img.src = cdnAssetUrl('/branding/meo-avatar.webp')
                                                    }}
                                                />
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-bold text-white truncate text-sm leading-tight">
                                                        {userInfo.name}
                                                    </p>
                                                    <p className="text-[11px] text-white/50 truncate mt-0.5">
                                                        {userInfo.email}
                                                    </p>
                                                    <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF5500]/20 text-[#FF5500] uppercase">
                                                            <CrownIcon size={10} className="text-[#F59E0B]" />
                                                            <span>
                                                                {(userInfo as any).tier === 'vip' ||
                                                                userInfo.isAdmin
                                                                    ? 'Hội Viên VIP'
                                                                    : 'Thành Viên'}
                                                            </span>
                                                        </span>
                                                        {displayAccountCode && (
                                                            <button
                                                                type="button"
                                                                onClick={handleCopyAccountCode}
                                                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono text-white/60 bg-white/[0.06] border border-white/10 hover:text-white transition cursor-pointer"
                                                                title="Sao chép mã tài khoản"
                                                            >
                                                                <span>
                                                                    {copiedCode ? 'Đã copy' : displayAccountCode}
                                                                </span>
                                                                {copiedCode ? (
                                                                    <CheckIcon size={10} className="text-emerald-400" />
                                                                ) : (
                                                                    <CopyIcon size={10} />
                                                                )}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="py-1 space-y-0.5">
                                                <Link href="/profile?tab=overview">
                                                    <a
                                                        onClick={() => setOpenDropdown(null)}
                                                        className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-white/90 hover:text-white hover:bg-white/[0.06] transition font-medium"
                                                    >
                                                        <UserIcon size={16} className="text-[#FF5500] shrink-0" />
                                                        <span>Tổng quan tài khoản</span>
                                                    </a>
                                                </Link>
                                                <Link href="/tu-phim">
                                                    <a
                                                        onClick={() => setOpenDropdown(null)}
                                                        className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-white/90 hover:text-white hover:bg-white/[0.06] transition font-medium"
                                                    >
                                                        <BookmarkIcon size={16} className="text-[#FF5500] shrink-0" />
                                                        <span>Tủ phim yêu thích</span>
                                                    </a>
                                                </Link>
                                                <Link href="/profile?tab=history">
                                                    <a
                                                        onClick={() => setOpenDropdown(null)}
                                                        className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-white/90 hover:text-white hover:bg-white/[0.06] transition font-medium"
                                                    >
                                                        <HistoryIcon size={16} className="text-[#FF5500] shrink-0" />
                                                        <span>Lịch sử xem phim</span>
                                                    </a>
                                                </Link>
                                                <Link href="/profile?tab=comments">
                                                    <a
                                                        onClick={() => setOpenDropdown(null)}
                                                        className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-white/90 hover:text-white hover:bg-white/[0.06] transition font-medium"
                                                    >
                                                        <MessageSquareIcon
                                                            size={16}
                                                            className="text-[#FF5500] shrink-0"
                                                        />
                                                        <span>Quản lý bình luận</span>
                                                    </a>
                                                </Link>
                                                <Link href="/profile?tab=settings">
                                                    <a
                                                        onClick={() => setOpenDropdown(null)}
                                                        className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-white/90 hover:text-white hover:bg-white/[0.06] transition font-medium"
                                                    >
                                                        <SettingsIcon size={16} className="text-[#FF5500] shrink-0" />
                                                        <span>Cài đặt tài khoản</span>
                                                    </a>
                                                </Link>

                                                <button
                                                    type="button"
                                                    onClick={openSupportChat}
                                                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[#FF5500] hover:bg-[#FF5500]/10 transition text-left cursor-pointer"
                                                    title="Mở hỗ trợ trực tuyến"
                                                >
                                                    <HeadphonesIcon size={16} className="text-[#FF5500] shrink-0" />
                                                    <div>
                                                        <span className="font-semibold block leading-tight">
                                                            Hỗ trợ trực tuyến
                                                        </span>
                                                        <span className="text-[10px] text-white/50">
                                                            Kênh trao đổi trực tiếp với BQT
                                                        </span>
                                                    </div>
                                                </button>
                                            </div>

                                            <div className="border-t border-white/[0.08] mt-1 pt-1">
                                                <button
                                                    type="button"
                                                    onClick={logoutHandler}
                                                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[#E50914] hover:bg-[#E50914]/10 transition font-semibold cursor-pointer"
                                                >
                                                    <LogOutIcon size={16} className="shrink-0" />
                                                    <span>Đăng xuất</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <Link href="/login">
                                    <a className="text-xs sm:text-sm font-semibold text-white/90 hover:text-white px-2 py-1 whitespace-nowrap transition-colors">
                                        Đăng nhập
                                    </a>
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {/* Mobile / Tablet Navigation Drawer (Mounted via Portal when open) */}
            {mobileDrawerOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Menu điều hướng"
                        className="fixed inset-0 z-[90] lg:hidden"
                    >
                        {/* Backdrop */}
                        <div
                            className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm transition-opacity"
                            onClick={() => setMobileDrawerOpen(false)}
                        />
                        <div className="fixed inset-y-0 left-0 z-[90] w-80 max-w-[85vw] bg-[var(--bg-surface,#12141d)] border-r border-[var(--border-subtle,rgba(255,255,255,0.08))] p-4 sm:p-5 shadow-2xl flex flex-col overflow-y-auto overscroll-contain animate-slideRight">
                            {/* Drawer Header */}
                            <div className="flex items-center justify-between pb-3.5 border-b border-white/[0.08] shrink-0">
                                <Link href="/phimhay">
                                    <a
                                        onClick={() => setMobileDrawerOpen(false)}
                                        className="flex items-center"
                                    >
                                        <MeoPhimLogo size="sm" />
                                    </a>
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setMobileDrawerOpen(false)}
                                    aria-label="Đóng menu"
                                    className="w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/15 border border-white/[0.08] text-white/75 hover:text-white flex items-center justify-center transition active:scale-95 touch-manipulation cursor-pointer"
                                >
                                    <XIcon size={17} />
                                </button>
                            </div>

                            {/* User Section (Logged in card vs Guest login buttons) */}
                            <div className="py-3.5 border-b border-white/[0.08] shrink-0">
                                {userInfo ? (
                                    <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                                        <div className="flex items-center gap-3 mb-3">
                                            <img
                                                src={resolvedAvatarSrc}
                                                alt={userInfo.name}
                                                referrerPolicy="no-referrer"
                                                loading="lazy"
                                                decoding="async"
                                                className="w-10 h-10 rounded-full ring-2 ring-[#FF5500]/70 object-cover shrink-0 bg-black"
                                                onError={(e) => {
                                                    const img = e.currentTarget
                                                    img.onerror = null
                                                    img.src = cdnAssetUrl('/branding/meo-avatar.webp')
                                                }}
                                            />
                                            <div className="flex-1 min-w-0">
                                                <p className="font-bold text-white truncate text-sm leading-tight">
                                                    {userInfo.name}
                                                </p>
                                                <div className="flex items-center flex-wrap gap-1.5 mt-1">
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#FF5500]/20 text-[#FF5500] uppercase">
                                                        <CrownIcon size={10} className="text-[#F59E0B]" />
                                                        <span>
                                                            {(userInfo as any).tier === 'vip' || userInfo.isAdmin
                                                                ? 'VIP'
                                                                : 'Thành Viên'}
                                                        </span>
                                                    </span>
                                                    {displayAccountCode && (
                                                        <button
                                                            type="button"
                                                            onClick={handleCopyAccountCode}
                                                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono text-white/60 bg-white/[0.06] border border-white/10 hover:text-white cursor-pointer"
                                                        >
                                                            <span>
                                                                {copiedCode ? 'Đã copy!' : displayAccountCode}
                                                            </span>
                                                            {copiedCode ? (
                                                                <CheckIcon size={10} className="text-emerald-400" />
                                                            ) : (
                                                                <CopyIcon size={10} />
                                                            )}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-1.5 text-xs font-medium">
                                            <Link href="/profile?tab=overview">
                                                <a
                                                    onClick={() => setMobileDrawerOpen(false)}
                                                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-white transition"
                                                >
                                                    <UserIcon size={14} className="text-[#FF5500] shrink-0" />
                                                    <span className="truncate">Hồ sơ</span>
                                                </a>
                                            </Link>
                                            <Link href="/tu-phim">
                                                <a
                                                    onClick={() => setMobileDrawerOpen(false)}
                                                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-white transition"
                                                >
                                                    <BookmarkIcon size={14} className="text-[#FF5500] shrink-0" />
                                                    <span className="truncate">Tủ phim</span>
                                                </a>
                                            </Link>
                                            <Link href="/profile?tab=history">
                                                <a
                                                    onClick={() => setMobileDrawerOpen(false)}
                                                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-white transition"
                                                >
                                                    <HistoryIcon size={14} className="text-[#FF5500] shrink-0" />
                                                    <span className="truncate">Lịch sử</span>
                                                </a>
                                            </Link>
                                            <Link href="/profile?tab=comments">
                                                <a
                                                    onClick={() => setMobileDrawerOpen(false)}
                                                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-white transition"
                                                >
                                                    <MessageSquareIcon
                                                        size={14}
                                                        className="text-[#FF5500] shrink-0"
                                                    />
                                                    <span className="truncate">Bình luận</span>
                                                </a>
                                            </Link>
                                            <Link href="/profile?tab=settings">
                                                <a
                                                    onClick={() => setMobileDrawerOpen(false)}
                                                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-white transition"
                                                >
                                                    <SettingsIcon size={14} className="text-[#FF5500] shrink-0" />
                                                    <span className="truncate">Cài đặt</span>
                                                </a>
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={openSupportChat}
                                                className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#FF5500]/10 text-[#FF5500] hover:bg-[#FF5500]/20 transition text-left cursor-pointer"
                                            >
                                                <HeadphonesIcon size={14} className="shrink-0" />
                                                <span className="truncate">Hỗ trợ BQT</span>
                                            </button>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMobileDrawerOpen(false)
                                                logoutHandler()
                                            }}
                                            className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#E50914]/10 text-[#E50914] hover:bg-[#E50914]/20 transition text-xs font-semibold cursor-pointer"
                                        >
                                            <LogOutIcon size={14} className="shrink-0" />
                                            <span>Đăng xuất</span>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-2">
                                        <Link href="/login">
                                            <a
                                                onClick={() => setMobileDrawerOpen(false)}
                                                className="flex items-center justify-center py-2.5 rounded-xl bg-gradient-to-r from-[#FF5500] to-[#FF7315] text-white font-bold text-xs shadow-md"
                                            >
                                                Đăng nhập
                                            </a>
                                        </Link>
                                        <Link href="/register">
                                            <a
                                                onClick={() => setMobileDrawerOpen(false)}
                                                className="flex items-center justify-center py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.10] text-white font-bold text-xs"
                                            >
                                                Đăng ký
                                            </a>
                                        </Link>
                                    </div>
                                )}
                            </div>

                            {/* Mobile Drawer VIP Banner & Watch Together Room */}
                            <div className="py-2.5 border-b border-white/[0.08] shrink-0 space-y-2">
                                <Link href="/profile?tab=vip">
                                    <a
                                        onClick={() => setMobileDrawerOpen(false)}
                                        className="flex items-center justify-between p-2.5 rounded-xl bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-[#FF5500]/20 border border-amber-500/30 text-white font-bold text-xs shadow-md active:scale-[0.98] transition-transform"
                                    >
                                        <div className="flex items-center gap-2">
                                            <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-[#F59E0B]">
                                                <CrownIcon size={14} />
                                            </div>
                                            <div>
                                                <div className="text-white text-xs font-bold flex items-center gap-1.5">
                                                    <span>Nâng cấp VIP</span>
                                                    <span className="text-[8px] px-1.5 py-0.2 rounded bg-amber-500/30 text-amber-300 font-extrabold uppercase">
                                                        Mới
                                                    </span>
                                                </div>
                                                <div className="text-[10px] text-slate-400 font-normal">
                                                    Không quảng cáo, max tốc độ
                                                </div>
                                            </div>
                                        </div>
                                        <span className="text-[10px] px-2.5 py-1 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#FF5500] text-black font-extrabold uppercase shadow-sm">
                                            Mua gói
                                        </span>
                                    </a>
                                </Link>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setMobileDrawerOpen(false)
                                        setOpenDropdown('tv')
                                    }}
                                    className="w-full flex items-center justify-between p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-white text-xs font-medium transition cursor-pointer"
                                >
                                    <div className="flex items-center gap-2">
                                        <TvIcon size={14} className="text-[#FF5500]" />
                                        <span>Phòng xem chung</span>
                                    </div>
                                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#FF5500]/20 text-[#FF5500] font-semibold">
                                        Trực tiếp
                                    </span>
                                </button>
                            </div>

                            {/* Main Drawer Navigation Links */}
                            <div className="py-3 space-y-1 border-b border-white/[0.08] text-sm font-medium text-white/80 shrink-0">
                                <Link href="/phimhay">
                                    <a
                                        onClick={() => setMobileDrawerOpen(false)}
                                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl transition ${
                                            isHomeActive
                                                ? 'bg-white text-[#0D0E12] font-bold'
                                                : 'hover:bg-white/[0.06] hover:text-white'
                                        }`}
                                    >
                                        <FlameIcon
                                            size={15}
                                            className={isHomeActive ? 'text-[#FF5500]' : 'text-white/70'}
                                        />
                                        <span>Trang chủ</span>
                                    </a>
                                </Link>

                                {tier2Categories.map(({ id, label, href, Icon, badge }) => {
                                    const isActive = activeTier2Id === id
                                    return (
                                        <Link key={id} href={href}>
                                            <a
                                                onClick={() => setMobileDrawerOpen(false)}
                                                className={`flex items-center justify-between px-3 py-2 rounded-xl transition ${
                                                    isActive
                                                        ? 'bg-white text-[#191b24] font-bold'
                                                        : 'hover:bg-white/[0.06] hover:text-white'
                                                }`}
                                            >
                                                <span className="flex items-center gap-2.5 min-w-0">
                                                    <Icon
                                                        size={15}
                                                        className={
                                                            isActive ? 'text-[#191b24]' : 'text-white/70'
                                                        }
                                                    />
                                                    <span className="truncate">{label}</span>
                                                </span>
                                                {badge && (
                                                    <span className="bg-[#E50914] text-white text-[10px] font-bold px-1.5 py-0.5 rounded leading-none shrink-0">
                                                        {badge}
                                                    </span>
                                                )}
                                            </a>
                                        </Link>
                                    )
                                })}
                            </div>

                            {/* Taxonomy Accordions */}
                            <div className="py-3 space-y-2 border-b border-white/[0.08] text-xs font-semibold flex-1">
                                <div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setMobileSection(mobileSection === 'genre' ? null : 'genre')
                                        }
                                        className="w-full flex items-center justify-between px-3 py-2 text-white font-semibold rounded-xl hover:bg-white/[0.05] transition cursor-pointer"
                                    >
                                        <span>Thể loại ({genres.length})</span>
                                        <ChevronDownIcon
                                            size={14}
                                            className={`transition-transform ${
                                                mobileSection === 'genre' ? 'rotate-180 text-[#FF5500]' : ''
                                            }`}
                                        />
                                    </button>
                                    {mobileSection === 'genre' && (
                                        <div className="grid grid-cols-2 gap-1.5 p-2 bg-white/[0.03] rounded-xl mt-1 max-h-56 overflow-y-auto">
                                            {genres.map((g) => (
                                                <Link
                                                    key={g.slug}
                                                    href={`/loc-phim?genre=${encodeURIComponent(g.slug)}`}
                                                >
                                                    <a
                                                        onClick={() => setMobileDrawerOpen(false)}
                                                        className="p-2 rounded-lg text-white/75 hover:text-[#FF5500] truncate font-medium"
                                                    >
                                                        {g.label}
                                                    </a>
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setMobileSection(mobileSection === 'country' ? null : 'country')
                                        }
                                        className="w-full flex items-center justify-between px-3 py-2 text-white font-semibold rounded-xl hover:bg-white/[0.05] transition cursor-pointer"
                                    >
                                        <span>Quốc gia ({countries.length})</span>
                                        <ChevronDownIcon
                                            size={14}
                                            className={`transition-transform ${
                                                mobileSection === 'country' ? 'rotate-180 text-[#FF5500]' : ''
                                            }`}
                                        />
                                    </button>
                                    {mobileSection === 'country' && (
                                        <div className="grid grid-cols-2 gap-1.5 p-2 bg-white/[0.03] rounded-xl mt-1 max-h-56 overflow-y-auto">
                                            {countries.map((c) => (
                                                <Link
                                                    key={c.slug}
                                                    href={`/loc-phim?country=${encodeURIComponent(c.slug)}`}
                                                >
                                                    <a
                                                        onClick={() => setMobileDrawerOpen(false)}
                                                        className="p-2 rounded-lg text-white/75 hover:text-[#FF5500] truncate font-medium"
                                                    >
                                                        {c.label}
                                                    </a>
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setMobileSection(mobileSection === 'year' ? null : 'year')
                                        }
                                        className="w-full flex items-center justify-between px-3 py-2 text-white font-semibold rounded-xl hover:bg-white/[0.05] transition cursor-pointer"
                                    >
                                        <span>Năm phát hành</span>
                                        <ChevronDownIcon
                                            size={14}
                                            className={`transition-transform ${
                                                mobileSection === 'year' ? 'rotate-180 text-[#FF5500]' : ''
                                            }`}
                                        />
                                    </button>
                                    {mobileSection === 'year' && (
                                        <div className="grid grid-cols-3 gap-1.5 p-2 bg-white/[0.03] rounded-xl mt-1">
                                            {years.map((y) => (
                                                <Link key={y} href={`/loc-phim?year=${y}`}>
                                                    <a
                                                        onClick={() => setMobileDrawerOpen(false)}
                                                        className="p-1.5 text-center rounded-lg text-white/75 hover:text-[#FF5500]"
                                                    >
                                                        {y}
                                                    </a>
                                                </Link>
                                            ))}
                                            <Link href="/loc-phim?year=before_2020">
                                                <a
                                                    onClick={() => setMobileDrawerOpen(false)}
                                                    className="col-span-3 p-1.5 text-center rounded-lg text-[#FF5500] hover:bg-white/[0.05] border border-white/[0.08]"
                                                >
                                                    Trước 2020
                                                </a>
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Bottom Actions */}
                            <div className="pt-3 space-y-2 shrink-0">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={toggleEyeComfortMode}
                                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-xs font-medium text-white/80 hover:text-white transition cursor-pointer"
                                    >
                                        {eyeComfortMode ? (
                                            <>
                                                <SunIcon size={14} className="text-[#FF5500]" />
                                                <span>Dịu mắt</span>
                                            </>
                                        ) : (
                                            <>
                                                <MoonIcon size={14} />
                                                <span>Rạp đêm</span>
                                            </>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMobileDrawerOpen(false)
                                            handleRandomMovie()
                                        }}
                                        disabled={loadingRandom}
                                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-xs font-medium text-[#FF5500] hover:bg-white/10 transition disabled:opacity-60 cursor-pointer"
                                    >
                                        <DiceIcon size={14} />
                                        <span>Ngẫu nhiên</span>
                                    </button>
                                </div>

                                <Link href="/loc-phim">
                                    <a
                                        onClick={() => setMobileDrawerOpen(false)}
                                        className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/[0.10] text-xs font-semibold text-white transition"
                                    >
                                        <SlidersIcon size={14} className="text-[#FF5500]" />
                                        <span>Bộ lọc nâng cao →</span>
                                    </a>
                                </Link>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    )
}

export default Header
