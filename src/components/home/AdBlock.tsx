

import { useAds } from '../../hooks/useAds';

interface AdBlockProps {
    className?: string;
    label?: string;
    placement?: string;
    customImage?: string;
    customLink?: string;
}

export function AdBlock({
    className = "",
    label = "اشتہار",
    placement = "between_news",
    customImage,
    customLink
}: AdBlockProps) {
    const { ad: fetchedAd, loading } = useAds(placement);

    // Prioritize custom ad if provided
    const ad = customImage ? { imageUrl: customImage, link: customLink || '#' } : fetchedAd;

    // Only show loading if we don't have a custom image and we are still fetching the generic ad
    if (loading && !customImage) {
        return <div className={`w-full bg-gray-50 animate-pulse rounded-xl h-24 my-8 ${className}`} />;
    }

    if (!ad) {
        return (
            <div className={`w-full bg-gray-100 border border-dashed border-gray-300 flex flex-col justify-center items-center py-10 my-8 transition-colors rounded-xl px-4 text-center ${className}`}>
                <span className="text-[12px] text-gray-600 tracking-widest font-sans mb-1">اسپانسر شدہ سیکشن</span>
                <div className="text-gray-500 font-bold text-xl tracking-widest">{label}</div>
            </div>
        );
    }

    return (
        <div className={`w-full flex justify-center my-8 ${className}`}>
            <a
                href={ad.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block max-w-full overflow-hidden rounded-xl border border-gray-100 hover:opacity-95 transition-all shadow-md hover:shadow-lg h-auto"
            >
                <div className="relative h-auto bg-gray-50 flex items-center justify-center">
                    <img
                        src={ad.imageUrl}
                        alt="Advertisement"
                        className="max-w-full h-auto block"
                        style={{ maxHeight: '80vh', width: 'auto' }}
                    />
                    <div className="absolute top-2 right-2 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded text-[10px] text-white font-bold tracking-widest">اشتہار</div>
                </div>
            </a>
        </div>
    );
}
