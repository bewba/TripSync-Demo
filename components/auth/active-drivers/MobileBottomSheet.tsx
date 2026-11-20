'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/router';
import {
    motion,
    useMotionValue,
    useTransform,
    useAnimationControls,
    useDragControls,
    type PanInfo,
} from 'framer-motion';
import {
    Search,
    BatteryFull,
    BatteryMedium,
    BatteryWarning,
    Timer,
    Gauge,
    ChevronUp,
    X,
} from 'lucide-react';
import type { ActiveDriverLocation } from '@/hooks/queries/useActiveDrivers';

export type SnapState = 'peek' | 'half' | 'full';

const TOP_BAR_HEIGHT = 57;

interface MobileBottomSheetProps {
    drivers: ActiveDriverLocation[];
    filteredDrivers: ActiveDriverLocation[];
    selectedDriverId: string | null;
    searchQuery: string;
    onSearchChange: (q: string) => void;
    onSelectDriver: (tripId: string | null) => void;
    onViewTripDetails: (tripId: string) => void;
    getStoppedSeconds: (driver: ActiveDriverLocation) => number;
    getGpsOffTimer: (driver: ActiveDriverLocation) => string;
    formatLastSeen: (driver: ActiveDriverLocation) => string;
}

export function MobileBottomSheet({
    drivers,
    filteredDrivers,
    selectedDriverId,
    searchQuery,
    onSearchChange,
    onSelectDriver,
    onViewTripDetails,
    getStoppedSeconds,
    getGpsOffTimer,
    formatLastSeen,
}: MobileBottomSheetProps) {
    const router = useRouter();
    const [snapState, setSnapState] = useState<SnapState>('peek');
    const [viewportHeight, setViewportHeight] = useState<number>(() =>
        typeof window !== 'undefined'
            ? window.visualViewport?.height || window.innerHeight
            : 800
    );

    const selectedDriver = selectedDriverId
        ? drivers.find((d) => d.tripId === selectedDriverId) ?? null
        : null;

    // Dynamically track visualViewport & window height for virtual keyboards / mobile browser chrome
    useEffect(() => {
        const updateHeight = () => {
            const h = window.visualViewport?.height || window.innerHeight;
            setViewportHeight(h);
        };
        updateHeight();
        window.addEventListener('resize', updateHeight);
        window.visualViewport?.addEventListener('resize', updateHeight);
        return () => {
            window.removeEventListener('resize', updateHeight);
            window.visualViewport?.removeEventListener('resize', updateHeight);
        };
    }, []);

    const fullHeight = Math.max(300, viewportHeight - TOP_BAR_HEIGHT);
    const peekHeight = selectedDriver ? 212 : 120;
    const halfHeight = Math.min(
        fullHeight - 40,
        Math.max(peekHeight + 80, Math.round(viewportHeight * 0.54))
    );

    const snapPoints: Record<SnapState, number> = {
        full: 0,
        half: Math.max(0, fullHeight - halfHeight),
        peek: Math.max(0, fullHeight - peekHeight),
    };

    const y = useMotionValue(snapPoints.peek);
    const controls = useAnimationControls();
    const dragControls = useDragControls();

    const visibleHeight = useTransform(y, (latestY) =>
        Math.max(peekHeight, fullHeight - latestY)
    );

    const snapTo = useCallback(
        (target: SnapState, immediate = false) => {
            setSnapState(target);
            const targetY = snapPoints[target];
            if (immediate) {
                y.set(targetY);
                controls.set({ y: targetY });
            } else {
                controls.start({
                    y: targetY,
                    transition: { type: 'spring', damping: 28, stiffness: 340 },
                });
            }
        },
        [controls, snapPoints.full, snapPoints.half, snapPoints.peek, y]
    );

    // Keep sheet aligned when viewport height or peekHeight changes
    useEffect(() => {
        controls.start({
            y: snapPoints[snapState],
            transition: { type: 'spring', damping: 28, stiffness: 340 },
        });
    }, [viewportHeight, peekHeight]);

    // Auto-snap to 'peek' whenever a new driver/pin is selected so the user sees the map focus
    const prevSelectedRef = useRef<string | null>(selectedDriverId);
    useEffect(() => {
        if (selectedDriverId && selectedDriverId !== prevSelectedRef.current) {
            snapTo('peek');
        }
        prevSelectedRef.current = selectedDriverId;
    }, [selectedDriverId, snapTo]);

    const handleHeaderPointerDown = (e: React.PointerEvent) => {
        const target = e.target as HTMLElement;
        if (target.closest('button, input, a, select, textarea')) return;
        dragControls.start(e);
    };

    const handleDragEnd = (
        _event: MouseEvent | TouchEvent | PointerEvent,
        info: PanInfo
    ) => {
        const offsetY = info.offset.y;
        const velocityY = info.velocity.y;
        let nextState: SnapState = snapState;

        // Quick-tap cycling
        if (Math.abs(offsetY) < 6 && Math.abs(velocityY) < 50) {
            nextState =
                snapState === 'peek'
                    ? 'half'
                    : snapState === 'half'
                    ? 'full'
                    : 'peek';
        } else if (velocityY < -300) {
            // Upward fling
            if (snapState === 'peek' && velocityY < -800) {
                nextState = 'full';
            } else {
                nextState = snapState === 'peek' ? 'half' : 'full';
            }
        } else if (velocityY > 300) {
            // Downward fling
            if (snapState === 'full' && velocityY > 800) {
                nextState = 'peek';
            } else {
                nextState = snapState === 'full' ? 'half' : 'peek';
            }
        } else if (offsetY < -180) {
            nextState = 'full';
        } else if (offsetY < -40) {
            nextState = snapState === 'peek' ? 'half' : 'full';
        } else if (offsetY > 180) {
            nextState = 'peek';
        } else if (offsetY > 40) {
            nextState = snapState === 'full' ? 'half' : 'peek';
        }

        snapTo(nextState);
    };

    const renderDriverCard = (driver: ActiveDriverLocation, compact = false) => {
        const isSelected = selectedDriverId === driver.tripId;
        const displaySpeed =
            driver.isOnline === false || driver.isGpsOff || driver.isStopped
                ? 0
                : driver.speed || 60;

        return (
            <div
                key={driver.tripId}
                onClick={() => {
                    onSelectDriver(driver.tripId);
                    snapTo('peek');
                }}
                className={`w-full text-left p-3 rounded-2xl transition-all duration-200 flex items-start gap-2.5 cursor-pointer border ${
                    isSelected
                        ? 'bg-blue-50/70 border-blue-300 shadow-sm ring-1 ring-blue-400/80'
                        : driver.isOnline === false
                        ? 'bg-slate-50/60 border-slate-200/80'
                        : 'bg-white border-slate-200/80 shadow-2xs'
                }`}
            >
                {/* Avatar */}
                <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                        isSelected
                            ? 'bg-blue-600 text-white'
                            : driver.isGpsOff || driver.isStopped
                            ? 'bg-rose-100/80 text-rose-600'
                            : driver.isOnline === false
                            ? 'bg-slate-200/80 text-slate-500'
                            : 'bg-blue-50 text-blue-600'
                    }`}
                >
                    {driver.driverName.charAt(0).toUpperCase()}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                        <h3
                            onClick={(e) => {
                                e.stopPropagation();
                                router.push({
                                    pathname: '/auth/trip-history',
                                    query: { tripId: driver.tripId },
                                });
                            }}
                            className="font-bold text-slate-900 text-sm truncate hover:text-blue-600 hover:underline"
                        >
                            {driver.driverName}
                        </h3>
                        {compact && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectDriver(null);
                                }}
                                className="p-1 text-slate-400 hover:text-slate-600 rounded-md"
                                aria-label="Clear selected driver"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>

                    {/* Status Line */}
                    <div className="flex items-center gap-1.5 mt-0.5">
                        {driver.isGpsOff ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600">
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                                <span>GPS Off</span>
                                <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                                    <Timer className="w-3 h-3" />
                                    {getGpsOffTimer(driver)}
                                </span>
                            </span>
                        ) : driver.isOnline === false ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                                <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                                Offline
                            </span>
                        ) : driver.isStopped ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600">
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                                Stopped ({getStoppedSeconds(driver)}s)
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Online
                            </span>
                        )}
                    </div>

                    <p className="text-xs font-medium text-slate-600 truncate mt-0.5">
                        {driver.origin} &rarr; {driver.destination}
                    </p>

                    <div className="flex items-center justify-between mt-2 text-[11px] text-slate-400 gap-2">
                        <span className="truncate">
                            {driver.isOnline === false
                                ? formatLastSeen(driver)
                                : `Updated ${new Date(driver.lastUpdate).toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                  })}`}
                        </span>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onViewTripDetails(driver.tripId);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-blue-50/80 hover:bg-blue-100 text-blue-600 border border-blue-200/80 font-bold text-[11px] transition-colors cursor-pointer shrink-0"
                        >
                            Details &rarr;
                        </button>
                    </div>
                </div>

                {/* Telemetry Tiles */}
                <div className="flex items-stretch gap-1 shrink-0">
                    <div className="w-10 py-1 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col items-center justify-center text-slate-700">
                        <Gauge className="w-3 h-3 text-slate-400 mb-0.5" />
                        <span className="text-[11px] font-extrabold leading-none text-slate-800 tabular-nums">
                            {displaySpeed}
                        </span>
                        <span className="text-[7px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                            KM/H
                        </span>
                    </div>

                    {driver.batteryLevel !== null && (
                        <div
                            className={`w-10 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 border ${
                                driver.batteryLevel > 50
                                    ? 'text-emerald-700 bg-emerald-50/80 border-emerald-200/90'
                                    : driver.batteryLevel > 20
                                    ? 'text-amber-800 bg-amber-50/80 border-amber-200/90'
                                    : 'text-rose-700 bg-rose-50/80 border-rose-200/90'
                            }`}
                        >
                            {driver.batteryLevel > 50 ? (
                                <BatteryFull className="w-3 h-3" />
                            ) : driver.batteryLevel > 20 ? (
                                <BatteryMedium className="w-3 h-3" />
                            ) : (
                                <BatteryWarning className="w-3 h-3" />
                            )}
                            <span className="text-[10px] font-extrabold tabular-nums">
                                {driver.batteryLevel}%
                            </span>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <motion.div
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: snapPoints.peek }}
            dragElastic={0.08}
            onDragEnd={handleDragEnd}
            animate={controls}
            style={{
                y,
                top: TOP_BAR_HEIGHT,
                height: fullHeight,
            }}
            className="fixed left-0 right-0 z-30 lg:hidden bg-white rounded-t-3xl shadow-[0_-8px_30px_rgba(15,23,42,0.14)] border-t border-slate-200/90 overflow-hidden"
        >
            <motion.div
                style={{ height: visibleHeight }}
                className="flex flex-col w-full"
            >
                {/* Drag Handle & Header */}
                <div
                    onPointerDown={handleHeaderPointerDown}
                    style={{ touchAction: 'none' }}
                    className="shrink-0 px-4 pt-2.5 pb-3 border-b border-slate-100 select-none cursor-grab active:cursor-grabbing bg-white"
                >
                    <div className="w-10 h-1.5 rounded-full bg-slate-300 mx-auto mb-2.5" />

                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                            <h2 className="font-bold text-slate-900 text-sm tracking-tight truncate">
                                Driver Roster
                            </h2>
                            <span className="text-[11px] font-bold text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full shrink-0">
                                {filteredDrivers.length}{' '}
                                {filteredDrivers.length === 1 ? 'driver' : 'drivers'}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                snapTo(
                                    snapState === 'peek'
                                        ? 'half'
                                        : snapState === 'half'
                                        ? 'full'
                                        : 'peek'
                                )
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 rounded-lg bg-slate-100 transition-colors cursor-pointer shrink-0"
                            aria-label="Toggle driver roster height"
                        >
                            <span>
                                {snapState === 'peek'
                                    ? 'Expand'
                                    : snapState === 'half'
                                    ? 'Full'
                                    : 'Minimize'}
                            </span>
                            <ChevronUp
                                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                    snapState === 'full' ? 'rotate-180' : ''
                                }`}
                            />
                        </button>
                    </div>

                    {/* Search Bar (shown when expanded) */}
                    {snapState !== 'peek' && (
                        <div className="relative mt-2.5">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Search drivers or routes..."
                                value={searchQuery}
                                onChange={(e) => onSearchChange(e.target.value)}
                                className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => onSearchChange('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                                    aria-label="Clear search"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Peek State: Selected Driver Summary or Prompt */}
                {snapState === 'peek' ? (
                    <div className="px-3 py-2.5 bg-white">
                        {selectedDriver ? (
                            renderDriverCard(selectedDriver, true)
                        ) : (
                            <p className="text-xs text-slate-400 text-center py-1">
                                Swipe up to browse all {drivers.length} active{' '}
                                {drivers.length === 1 ? 'driver' : 'drivers'}
                            </p>
                        )}
                    </div>
                ) : (
                    /* Scrollable List (half / full) */
                    <div
                        className="flex-1 min-h-0 overflow-y-scroll overscroll-contain p-3 space-y-2.5"
                        style={{
                            WebkitOverflowScrolling: 'touch',
                            touchAction: 'pan-y',
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                    >
                        {filteredDrivers.length === 0 ? (
                            <div className="text-center text-slate-500 text-sm py-8">
                                No drivers found.
                            </div>
                        ) : (
                            filteredDrivers.map((driver) => renderDriverCard(driver))
                        )}
                    </div>
                )}
            </motion.div>
        </motion.div>
    );
}
