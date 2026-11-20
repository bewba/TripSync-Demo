import React from 'react';


export const Hero = () => {

    return (
        <div className="mb-6 sm:mb-12 text-center">
            <span className="text-secondary font-bold text-xs sm:text-sm tracking-widest uppercase block mb-1.5 sm:mb-2">
                New Dispatch
            </span>
            <h2 className="font-headline font-extrabold text-2xl sm:text-4xl lg:text-5xl text-on-surface leading-tight">
                Plan Trip
            </h2>
            <p className="hidden sm:block text-on-surface-variant mt-4 leading-relaxed">
                Configure logistical routes with real-time precision.
            </p>
        </div>
    )
}