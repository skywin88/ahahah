import React, { useState } from 'react'
import {
    Check,
    Maximize,
    Minimize,
    Pause,
    PictureInPicture2,
    Play,
    RectangleHorizontal,
    RotateCcw,
    RotateCw,
    Settings,
    SkipForward,
    Subtitles,
    Volume1,
    Volume2,
    VolumeX,
    X,
} from 'lucide-react'
import {
    CinemaControlsProps,
    PLAYBACK_RATES,
    formatCinemaTime,
} from 'hooks/useCinemaPlayerEngine'

type MobileSettingsTab = 'quality' | 'speed' | 'subtitles'

const CinemaControls: React.FC<CinemaControlsProps> = ({
    controlsVisible,
    isPlaying,
    isMuted,
    volume,
    displayTime,
    duration,
    bufferedPct,
    progressPct,
    isScrubbing,
    scrubTime,
    isHoveringTimeline,
    hoverTime,
    tooltipPct,
    isFullscreen,
    theaterMode,
    hasNextEpisode,
    showSettings,
    qualities,
    currentQuality,
    activeLevelHeight,
    playbackRate,
    subtitles,
    activeSubtitleIdx,
    timelineRef,
    onTogglePlay,
    onSeekRelative,
    onToggleMute,
    onUpdateVolume,
    onToggleFullscreen,
    onTogglePiP,
    onToggleTheaterMode,
    onNextEpisode,
    onToggleSettings,
    onCloseSettings,
    onSelectQuality,
    onSelectSpeed,
    onSelectSubtitle,
    onStartScrubbing,
    onTimelineMouseMove,
    onTimelineMouseLeave,
    onDockMouseEnter,
    onDockMouseLeave,
}) => {
    const [mobileTab, setMobileTab] = useState<MobileSettingsTab>('quality')
    const volumeSliderPct = isMuted ? 0 : Math.round(volume * 100)

    return (
        <>
            {/* Mobile Tabbed Settings Sheet (< md) */}
            {showSettings && (
                <div
                    data-no-popunder="true"
                    onClick={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    onTouchEnd={(e) => e.stopPropagation()}
                    className="md:hidden absolute inset-x-2 bottom-14 z-[70] rounded-xl bg-[#141620]/[0.97] backdrop-blur-xl border border-white/15 p-2.5 shadow-2xl text-xs select-none max-h-[75%] flex flex-col"
                >
                    <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10 shrink-0">
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                data-no-popunder="true"
                                onClick={() => setMobileTab('quality')}
                                className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                                    mobileTab === 'quality'
                                        ? 'bg-gradient-to-r from-[#ff5e1a] to-[#ff9a3c] text-white'
                                        : 'bg-white/[0.06] text-white/70'
                                }`}
                            >
                                Chất lượng
                            </button>
                            <button
                                type="button"
                                data-no-popunder="true"
                                onClick={() => setMobileTab('speed')}
                                className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                                    mobileTab === 'speed'
                                        ? 'bg-gradient-to-r from-[#ff5e1a] to-[#ff9a3c] text-white'
                                        : 'bg-white/[0.06] text-white/70'
                                }`}
                            >
                                Tốc độ ({playbackRate}x)
                            </button>
                            <button
                                type="button"
                                data-no-popunder="true"
                                onClick={() => setMobileTab('subtitles')}
                                className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                                    mobileTab === 'subtitles'
                                        ? 'bg-gradient-to-r from-[#ff5e1a] to-[#ff9a3c] text-white'
                                        : 'bg-white/[0.06] text-white/70'
                                }`}
                            >
                                Phụ đề
                            </button>
                        </div>
                        <button
                            type="button"
                            data-no-popunder="true"
                            onClick={onCloseSettings}
                            aria-label="Đóng cài đặt"
                            className="w-8 h-8 rounded-full bg-white/10 text-white/80 flex items-center justify-center shrink-0 active:bg-white/20"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="overflow-y-auto">
                        {mobileTab === 'quality' && (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                                {qualities.map((q) => {
                                    const active = currentQuality === q.index
                                    const labelText =
                                        q.index === -1 && activeLevelHeight > 0
                                            ? `Auto (${activeLevelHeight}p)`
                                            : q.label
                                    return (
                                        <button
                                            key={q.index}
                                            type="button"
                                            data-no-popunder="true"
                                            onClick={() => {
                                                onSelectQuality(q.index)
                                                onCloseSettings()
                                            }}
                                            className={`min-h-[44px] px-2.5 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                                                active
                                                    ? 'bg-gradient-to-r from-[#ff5e1a] to-[#ff9a3c] text-white'
                                                    : 'bg-white/[0.07] text-white/80'
                                            }`}
                                        >
                                            <span className="truncate">{labelText}</span>
                                            {active && <Check className="w-3.5 h-3.5 shrink-0 ml-1" />}
                                        </button>
                                    )
                                })}
                            </div>
                        )}

                        {mobileTab === 'speed' && (
                            <div className="grid grid-cols-3 gap-1.5">
                                {PLAYBACK_RATES.map((rate) => {
                                    const active = playbackRate === rate
                                    return (
                                        <button
                                            key={rate}
                                            type="button"
                                            data-no-popunder="true"
                                            onClick={() => {
                                                onSelectSpeed(rate)
                                                onCloseSettings()
                                            }}
                                            className={`min-h-[44px] py-2 rounded-lg font-mono text-[11px] font-semibold transition ${
                                                active
                                                    ? 'bg-gradient-to-r from-[#ff5e1a] to-[#ff9a3c] text-white'
                                                    : 'bg-white/[0.07] text-white/80'
                                            }`}
                                        >
                                            {rate}x
                                        </button>
                                    )
                                })}
                            </div>
                        )}

                        {mobileTab === 'subtitles' && (
                            <div className="flex flex-wrap gap-1.5">
                                <button
                                    type="button"
                                    data-no-popunder="true"
                                    onClick={() => {
                                        onSelectSubtitle(-1)
                                        onCloseSettings()
                                    }}
                                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-[11px] font-semibold transition ${
                                        activeSubtitleIdx === -1
                                            ? 'bg-white/20 text-white font-semibold'
                                            : 'bg-white/[0.07] text-white/75'
                                    }`}
                                >
                                    Tắt phụ đề
                                </button>
                                {subtitles.map((sub, idx) => {
                                    const active = activeSubtitleIdx === idx
                                    return (
                                        <button
                                            key={`${sub.lang}-${idx}`}
                                            type="button"
                                            data-no-popunder="true"
                                            onClick={() => {
                                                onSelectSubtitle(idx)
                                                onCloseSettings()
                                            }}
                                            className={`min-h-[44px] px-3.5 py-2 rounded-lg text-[11px] font-semibold transition ${
                                                active
                                                    ? 'bg-gradient-to-r from-[#ff5e1a] to-[#ff9a3c] text-white font-semibold'
                                                    : 'bg-white/[0.07] text-white/80'
                                            }`}
                                        >
                                            {sub.label || sub.lang}
                                        </button>
                                    )
                                })}
                                {subtitles.length === 0 && (
                                    <span className="text-[11px] text-white/45 py-2 px-1">
                                        Phim dùng phụ đề gắn sẵn (Hardsub)
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Cinema Controls Bottom Bar (Responsive Mobile Edge-to-Edge & Desktop Glass Capsule) */}
            <div
                data-no-popunder="true"
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                onMouseEnter={onDockMouseEnter}
                onMouseLeave={onDockMouseLeave}
                className={`absolute inset-x-0 md:inset-x-5 bottom-0 md:bottom-3.5 z-30 bg-gradient-to-t from-black/95 via-black/80 to-transparent md:bg-[#0e1017]/85 md:backdrop-blur-2xl border-t md:border border-white/[0.1] px-2.5 md:px-4 pt-2 md:pt-3 pb-2 md:pb-3 md:rounded-2xl md:shadow-[0_16px_48px_rgba(0,0,0,0.65)] transition-all duration-300 ${
                    controlsVisible
                        ? 'opacity-100 translate-y-0 pointer-events-auto'
                        : 'opacity-0 translate-y-2 md:translate-y-3 pointer-events-none'
                }`}
            >
                {/* Timeline Scrubber */}
                <div
                    ref={timelineRef}
                    role="slider"
                    tabIndex={0}
                    aria-label="Thanh tiến trình phát phim"
                    aria-valuemin={0}
                    aria-valuemax={Math.floor(duration || 0)}
                    aria-valuenow={Math.floor(displayTime || 0)}
                    data-no-popunder="true"
                    onPointerDown={(e) => {
                        e.stopPropagation()
                        if (e.isPrimary) {
                            try {
                                e.currentTarget.setPointerCapture(e.pointerId)
                            } catch {}
                            onStartScrubbing(e.clientX, e.pointerId)
                        }
                    }}
                    onPointerUp={(e) => {
                        e.stopPropagation()
                        try {
                            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                                e.currentTarget.releasePointerCapture(e.pointerId)
                            }
                        } catch {}
                    }}
                    onMouseDown={(e) => {
                        e.stopPropagation()
                    }}
                    onTouchStart={(e) => {
                        e.stopPropagation()
                    }}
                    onClick={(e) => e.stopPropagation()}
                    onMouseMove={onTimelineMouseMove}
                    onMouseLeave={onTimelineMouseLeave}
                    className="group/timeline relative w-full py-3 md:py-2 mb-1 md:mb-2 cursor-pointer flex items-center touch-none select-none"
                >
                    {/* Time Tooltip */}
                    {((isHoveringTimeline || isScrubbing) && duration > 0) && (
                        <div
                            className="pointer-events-none absolute bottom-full mb-1.5 md:mb-2 -translate-x-1/2 px-2.5 py-0.5 md:py-1 rounded-full bg-[#0e1017]/[0.92] backdrop-blur-xl border border-white/[0.15] text-[11px] font-mono tabular-nums font-semibold text-white shadow-[0_8px_24px_rgba(0,0,0,0.6)] whitespace-nowrap z-50"
                            style={{ left: `${tooltipPct}%` }}
                        >
                            {formatCinemaTime(isScrubbing ? scrubTime : hoverTime)}
                        </div>
                    )}

                    {/* Base Track */}
                    <div
                        className={`relative w-full ${
                            isScrubbing ? 'h-2' : 'h-1 group-hover/timeline:h-2'
                        } bg-white/[0.2] md:bg-white/[0.15] rounded-full overflow-hidden transition-all duration-200`}
                    >
                        {/* Buffer Bar */}
                        <div
                            className="absolute inset-y-0 left-0 bg-white/35 md:bg-white/30 rounded-full pointer-events-none transition-all duration-200"
                            style={{ width: `${bufferedPct}%` }}
                        />
                        {/* Active Progress Bar */}
                        <div
                            className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#ff5e1a] to-[#ff9a3c] rounded-full pointer-events-none"
                            style={{ width: `${progressPct}%` }}
                        />
                    </div>

                    {/* Glowing Capsule Scrubber Thumb */}
                    <div
                        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full bg-[#ff9a3c] border-2 border-white shadow-[0_0_12px_#ff5e1a] transition-all duration-150 ${
                            isScrubbing
                                ? 'w-4 h-4 opacity-100 scale-110'
                                : 'w-3.5 h-3.5 opacity-0 scale-75 group-hover/timeline:opacity-100 group-hover/timeline:scale-100'
                        }`}
                        style={{ left: `${progressPct}%` }}
                    />
                </div>

                {/* Bottom Controls Cluster */}
                <div className="relative flex items-center justify-between gap-1.5 md:gap-2">
                    {/* Left Cluster */}
                    <div className="flex items-center gap-1 md:gap-2.5 min-w-0 shrink-0">
                        {/* Prominent Play/Pause Button */}
                        <button
                            type="button"
                            data-no-popunder="true"
                            onClick={(e) => {
                                e.stopPropagation()
                                onTogglePlay()
                            }}
                            aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
                            title={isPlaying ? 'Tạm dừng (Space / K)' : 'Phát (Space / K)'}
                            className="w-10 h-10 min-w-[40px] min-h-[40px] md:w-10 md:h-10 rounded-full bg-white/15 md:bg-white/10 hover:bg-[var(--accent)] hover:text-white text-white transition flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
                        >
                            {isPlaying ? (
                                <Pause className="w-4 h-4 fill-current" />
                            ) : (
                                <Play className="w-4 h-4 ml-0.5 fill-current" />
                            )}
                        </button>

                        {/* Seek Backward 10s */}
                        <button
                            type="button"
                            data-no-popunder="true"
                            onClick={(e) => {
                                e.stopPropagation()
                                onSeekRelative(-10)
                            }}
                            aria-label="Tua lùi 10 giây"
                            title="Tua lùi 10s (←)"
                            className="flex relative w-10 h-10 min-w-[40px] min-h-[40px] md:w-9 md:h-9 md:min-w-[36px] md:min-h-[36px] rounded-full hover:bg-white/10 active:bg-white/20 text-white/80 hover:text-white transition items-center justify-center shrink-0 cursor-pointer"
                        >
                            <RotateCcw className="w-[18px] h-[18px]" />
                            <span className="absolute text-[8px] font-bold leading-none mt-[1px]">
                                10
                            </span>
                        </button>

                        {/* Seek Forward 10s */}
                        <button
                            type="button"
                            data-no-popunder="true"
                            onClick={(e) => {
                                e.stopPropagation()
                                onSeekRelative(10)
                            }}
                            aria-label="Tua tiến 10 giây"
                            title="Tua tiến 10s (→)"
                            className="flex relative w-10 h-10 min-w-[40px] min-h-[40px] md:w-9 md:h-9 md:min-w-[36px] md:min-h-[36px] rounded-full hover:bg-white/10 active:bg-white/20 text-white/80 hover:text-white transition items-center justify-center shrink-0 cursor-pointer"
                        >
                            <RotateCw className="w-[18px] h-[18px]" />
                            <span className="absolute text-[8px] font-bold leading-none mt-[1px]">
                                10
                            </span>
                        </button>

                        {/* Volume Cluster with Smooth Desktop Hover Slider & Mobile Mute */}
                        <div className="flex group/vol items-center">
                            <button
                                type="button"
                                data-no-popunder="true"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onToggleMute()
                                }}
                                aria-label={isMuted || volume === 0 ? 'Bật tiếng' : 'Tắt tiếng'}
                                title={isMuted || volume === 0 ? 'Bật tiếng (M)' : 'Tắt tiếng (M)'}
                                className={`w-10 h-10 min-w-[40px] min-h-[40px] md:w-9 md:h-9 md:min-w-[36px] md:min-h-[36px] rounded-full hover:bg-white/10 transition flex items-center justify-center shrink-0 cursor-pointer ${
                                    isMuted || volume === 0
                                        ? 'bg-[#ff5e1a]/25 md:bg-transparent border border-[#ff5e1a]/50 md:border-transparent text-[#ff9a3c]'
                                        : 'text-white/80 hover:text-white'
                                }`}
                            >
                                {isMuted || volume === 0 ? (
                                    <VolumeX className="w-[18px] h-[18px] text-[#ff5e1a]" />
                                ) : volume < 0.5 ? (
                                    <Volume1 className="w-[18px] h-[18px]" />
                                ) : (
                                    <Volume2 className="w-[18px] h-[18px]" />
                                )}
                            </button>
                            <div className="hidden md:flex items-center w-0 group-hover/vol:w-20 focus-within:w-20 opacity-0 group-hover/vol:opacity-100 focus-within:opacity-100 overflow-hidden transition-all duration-200">
                                <input
                                    type="range"
                                    role="slider"
                                    min="0"
                                    max="1"
                                    step="0.02"
                                    value={isMuted ? 0 : volume}
                                    onChange={(e) => onUpdateVolume(parseFloat(e.target.value))}
                                    aria-label="Âm lượng"
                                    data-no-popunder="true"
                                    style={{
                                        background: `linear-gradient(to right, #ff5e1a 0%, #ff9a3c ${volumeSliderPct}%, rgba(255,255,255,0.2) ${volumeSliderPct}%, rgba(255,255,255,0.2) 100%)`,
                                    }}
                                    className="meophim-vol-slider w-[72px] ml-1 h-1 rounded-full appearance-none cursor-pointer focus:outline-none"
                                />
                            </div>
                        </div>

                        {/* Frosted Time Pill */}
                        <div className="px-2 md:px-2.5 py-0.5 md:py-1 rounded-full bg-white/[0.08] md:bg-white/[0.06] border border-white/[0.1] md:border-white/[0.08] tabular-nums font-mono text-[10px] md:text-xs text-white/90 whitespace-nowrap shrink-0">
                            <span className="text-white font-semibold">
                                {formatCinemaTime(displayTime)}
                            </span>
                            <span className="text-white/40 mx-0.5 md:mx-1">/</span>
                            <span className="text-white/70">{formatCinemaTime(duration)}</span>
                        </div>
                    </div>

                    {/* Right Cluster */}
                    <div className="flex items-center gap-1 md:gap-1.5 shrink-0">
                        {/* Quick Next Episode */}
                        {hasNextEpisode && onNextEpisode && (
                            <button
                                type="button"
                                data-no-popunder="true"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onNextEpisode()
                                }}
                                aria-label="Tập tiếp theo"
                                title="Chuyển tập kế tiếp"
                                className="w-10 h-10 min-w-[40px] min-h-[40px] md:w-9 md:h-9 md:min-w-[36px] md:min-h-[36px] rounded-full hover:bg-white/10 active:bg-white/20 text-white/80 hover:text-[#ff9a3c] transition flex items-center justify-center cursor-pointer active:scale-95"
                            >
                                <SkipForward className="w-[18px] h-[18px]" />
                            </button>
                        )}

                        {/* Settings Button + Desktop Glass Popover */}
                        <div className="relative">
                            <button
                                type="button"
                                data-no-popunder="true"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onToggleSettings()
                                }}
                                aria-label="Cài đặt trình phát"
                                title="Cài đặt (Chất lượng, Tốc độ, Phụ đề)"
                                className={`w-10 h-10 min-w-[40px] min-h-[40px] md:w-9 md:h-9 md:min-w-[36px] md:min-h-[36px] rounded-full transition flex items-center justify-center cursor-pointer ${
                                    showSettings
                                        ? 'bg-[var(--accent)] text-white shadow-[0_0_16px_rgba(255,94,26,0.45)]'
                                        : 'hover:bg-white/10 active:bg-white/20 text-white/80 hover:text-white'
                                }`}
                            >
                                <Settings
                                    className={`w-[18px] h-[18px] transition-transform duration-300 ${
                                        showSettings ? 'rotate-45' : ''
                                    }`}
                                />
                            </button>

                            {/* Desktop Settings Popover (>= md) */}
                            {showSettings && (
                                <div
                                    data-no-popunder="true"
                                    className="hidden md:block absolute bottom-full right-0 mb-3.5 w-72 rounded-2xl bg-[#161822] border border-white/15 p-3.5 shadow-2xl shadow-black/80 z-[70] space-y-3.5 text-xs select-none"
                                >
                                    {/* Quality Selector */}
                                    <div>
                                        <div className="text-[11px] font-semibold uppercase tracking-wider text-white/50 mb-2">
                                            Độ phân giải
                                        </div>
                                        <div className="grid grid-cols-2 gap-1.5">
                                            {qualities.map((q) => {
                                                const active = currentQuality === q.index
                                                const labelText =
                                                    q.index === -1 && activeLevelHeight > 0
                                                        ? `Auto (${activeLevelHeight}p)`
                                                        : q.label
                                                return (
                                                    <button
                                                        key={q.index}
                                                        type="button"
                                                        data-no-popunder="true"
                                                        onClick={() => onSelectQuality(q.index)}
                                                        className={`px-2.5 py-1.5 rounded-xl font-medium transition flex items-center justify-between cursor-pointer ${
                                                            active
                                                                ? 'bg-gradient-to-r from-[#ff5e1a] to-[#ff9a3c] text-white font-semibold shadow-[0_0_14px_rgba(255,94,26,0.35)]'
                                                                : 'bg-white/[0.06] hover:bg-white/[0.12] text-white/80'
                                                        }`}
                                                    >
                                                        <span className="truncate">{labelText}</span>
                                                        {active && <Check className="w-3 h-3 shrink-0 ml-1" />}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    </div>

                                    {/* Playback Speed Selector */}
                                    <div className="pt-2.5 border-t border-white/[0.08]">
                                        <div className="text-[11px] font-semibold uppercase tracking-wider text-white/50 mb-2">
                                            Tốc độ phát
                                        </div>
                                        <div className="grid grid-cols-3 gap-1.5">
                                            {PLAYBACK_RATES.map((rate) => {
                                                const active = playbackRate === rate
                                                return (
                                                    <button
                                                        key={rate}
                                                        type="button"
                                                        data-no-popunder="true"
                                                        onClick={() => onSelectSpeed(rate)}
                                                        className={`py-1.5 rounded-xl font-mono text-[11px] font-semibold transition cursor-pointer ${
                                                            active
                                                                ? 'bg-gradient-to-r from-[#ff5e1a] to-[#ff9a3c] text-white shadow-[0_0_12px_rgba(255,94,26,0.35)]'
                                                                : 'bg-white/[0.06] hover:bg-white/[0.12] text-white/80'
                                                        }`}
                                                    >
                                                        {rate}x
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    </div>

                                    {/* Subtitles Toggle */}
                                    <div className="pt-2.5 border-t border-white/[0.08]">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/50 flex items-center gap-1.5">
                                                <Subtitles className="w-3.5 h-3.5 text-[#ff9a3c]" />
                                                <span>Phụ đề</span>
                                            </span>
                                            {subtitles.length === 0 && (
                                                <span className="text-[10px] text-white/40">
                                                    Không có phụ đề rời
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                            <button
                                                type="button"
                                                data-no-popunder="true"
                                                onClick={() => onSelectSubtitle(-1)}
                                                className={`px-2.5 py-1.5 rounded-xl font-medium transition cursor-pointer ${
                                                    activeSubtitleIdx === -1
                                                        ? 'bg-white/20 text-white font-semibold'
                                                        : 'bg-white/[0.06] hover:bg-white/[0.12] text-white/75'
                                                }`}
                                            >
                                                Tắt
                                            </button>
                                            {subtitles.map((sub, idx) => {
                                                const active = activeSubtitleIdx === idx
                                                return (
                                                    <button
                                                        key={`${sub.lang}-${idx}`}
                                                        type="button"
                                                        data-no-popunder="true"
                                                        onClick={() => onSelectSubtitle(idx)}
                                                        className={`px-2.5 py-1.5 rounded-xl font-medium transition cursor-pointer ${
                                                            active
                                                                ? 'bg-gradient-to-r from-[#ff5e1a] to-[#ff9a3c] text-white font-semibold'
                                                                : 'bg-white/[0.06] hover:bg-white/[0.12] text-white/80'
                                                        }`}
                                                    >
                                                        {sub.label || sub.lang}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Picture-in-Picture (PiP) */}
                        <button
                            type="button"
                            data-no-popunder="true"
                            onClick={(e) => {
                                e.stopPropagation()
                                onTogglePiP()
                            }}
                            aria-label="Picture-in-Picture"
                            title="Thu nhỏ nổi (PiP)"
                            className="hidden md:flex w-9 h-9 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition items-center justify-center cursor-pointer"
                        >
                            <PictureInPicture2 className="w-[18px] h-[18px]" />
                        </button>

                        {/* Theater Mode */}
                        {onToggleTheaterMode && (
                            <button
                                type="button"
                                data-no-popunder="true"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onToggleTheaterMode()
                                }}
                                aria-label="Chế độ rạp phim"
                                title={theaterMode ? 'Thoát rạp phim' : 'Chế độ rạp phim'}
                                className={`hidden md:flex w-9 h-9 rounded-full transition items-center justify-center cursor-pointer ${
                                    theaterMode
                                        ? 'bg-[#ff5e1a]/25 text-[#ff9a3c] border border-[#ff5e1a]/40'
                                        : 'hover:bg-white/10 text-white/80 hover:text-white'
                                }`}
                            >
                                <RectangleHorizontal className="w-[18px] h-[18px]" />
                            </button>
                        )}

                        {/* Fullscreen */}
                        <button
                            type="button"
                            data-no-popunder="true"
                            onClick={(e) => {
                                e.stopPropagation()
                                onToggleFullscreen()
                            }}
                            aria-label={isFullscreen ? 'Thu nhỏ màn hình' : 'Toàn màn hình'}
                            title={isFullscreen ? 'Thu nhỏ (F)' : 'Toàn màn hình (F)'}
                            className="w-10 h-10 min-w-[40px] min-h-[40px] md:w-9 md:h-9 md:min-w-[36px] md:min-h-[36px] rounded-full hover:bg-white/10 active:bg-white/20 text-white/80 hover:text-white transition flex items-center justify-center cursor-pointer active:scale-95"
                        >
                            {isFullscreen ? (
                                <Minimize className="w-[18px] h-[18px]" />
                            ) : (
                                <Maximize className="w-[18px] h-[18px]" />
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </>
    )
}

export default CinemaControls
