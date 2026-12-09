import { Link } from 'react-router-dom';
import { HeroSection } from '../components/home/HeroSection';

import { TelanganaSection } from '../components/home/TelanganaSection';
import { NewsSection, VideoSection } from '../components/home/NewsSection';
import { Sidebar as HomeSidebar } from '../components/home/Sidebar';
import { AdBlock } from '../components/home/AdBlock';
import { LatestNewsSection } from '../components/home/LatestNewsSection';
import { RegionalAndOffbeatSection } from '../components/home/RegionalAndOffbeatSection';
import { CategoryFeatureSection, CategoryGridSection } from '../components/home/CategoryFeatureSection';
import { NewsTicker } from '../components/NewsTicker';
import { useNews } from '../hooks/useNews';
import { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';

const stripHtml = (html: string) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    // Pasted text often uses non-breaking spaces, which stops lines wrapping between words
    return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
};

export function Home() {
    const { news, loading, formatTime } = useNews('All', 50);
    const [livePageEnabled, setLivePageEnabled] = useState(true);

    useEffect(() => {
        const unsubscribe = onSnapshot(doc(db, 'settings', 'live_config'), (snap) => {
            if (snap.exists()) {
                setLivePageEnabled(snap.data().livePageEnabled ?? true);
            }
        });
        return () => unsubscribe();
    }, []);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-screen bg-white">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary"></div>
            </div>
        );
    }

    // Process news into sections
    const heroNews = news.slice(0, 6);
    const heroLeadStory = heroNews[0] ? {
        id: heroNews[0].id,
        title: heroNews[0].title,
        category: heroNews[0].category,
        image: heroNews[0].imageUrl,
        time: formatTime(heroNews[0].createdAt),
        excerpt: stripHtml(heroNews[0].content).substring(0, 200) + '...',
        titleFont: heroNews[0].titleFont,
        contentFont: heroNews[0].contentFont
    } : null;

    // Use news from index 1 onwards for sidebar top stories (index 0 is hero)
    const heroTopStories = news.slice(1, 9).map(item => ({
        id: item.id,
        title: item.title,
        category: item.category,
        image: item.imageUrl,
        time: formatTime(item.createdAt),
        titleFont: (item as any).titleFont
    }));

    const latestNewsItems = news.slice(0, 10).map(item => ({
        id: item.id,
        location: item.category,
        title: item.title,
        excerpt: stripHtml(item.content).substring(0, 120) + '...',
        titleFont: (item as any).titleFont
    }));

    const telanganaNews = news.filter(n =>
        n.category === 'حیدرآباد' ||
        n.category === 'تلنگانہ' ||
        n.category === 'آندھرا پردیش' ||
        // legacy fallbacks
        n.category === 'Deccan News' ||
        n.category === 'دکن نیوز' ||
        n.category === 'Hyderabad' ||
        n.category === 'Telangana'
    );
    const telanganaFeature = telanganaNews[0] ? {
        id: telanganaNews[0].id,
        title: telanganaNews[0].title,
        image: telanganaNews[0].imageUrl,
        category: telanganaNews[0].category,
        time: formatTime(telanganaNews[0].createdAt),
        excerpt: stripHtml(telanganaNews[0].content).substring(0, 150) + '...',
        titleFont: (telanganaNews[0] as any).titleFont
    } : null;

    const telanganaList = telanganaNews.slice(1, 7).map(item => ({
        id: item.id,
        title: item.title,
        time: formatTime(item.createdAt),
        image: item.imageUrl,
        titleFont: (item as any).titleFont
    }));

    const regionalItems = news.slice(10, 16).map(item => ({
        id: item.id,
        time: formatTime(item.createdAt),
        title: item.title,
        image: item.imageUrl,
        titleFont: (item as any).titleFont
    }));

    const offbeatItems = news.slice(16, 20).map(item => ({
        id: item.id,
        time: formatTime(item.createdAt),
        title: item.title,
        titleFont: (item as any).titleFont
    }));

    const worldNews = news.filter(n =>
        n.category === 'عالمی خبریں' ||
        n.category === 'World News' ||
        n.category === 'International'
    ).slice(0, 2).map(item => ({
        id: item.id,
        title: item.title,
        category: item.category,
        image: item.imageUrl,
        time: formatTime(item.createdAt),
        titleFont: (item as any).titleFont
    }));


    // Separate live news articles
    // Note: We check specifically for showInLive (new system) or isLive (legacy)
    const liveNews = news.filter(n => (n as any).showInLive || n.isLive);

    return (
        <div className="pt-0 text-right">

            {/* === NEWS TICKER RTL === */}
            <NewsTicker items={news.slice(0, 10).map(n => ({ id: n.id, title: n.title }))} />

            {/* === LIVE NEWS STRIP RTL === */}
            {livePageEnabled && liveNews.length > 0 && (
                <div className="w-full bg-red-600 text-white px-4 py-3 flex flex-row-reverse items-center gap-4 overflow-x-auto scrollbar-hide" dir="rtl">
                    <div className="flex-shrink-0 flex flex-row-reverse items-center gap-2 border-l border-red-400 pl-4">
                        <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping"></span>
                        <span className="text-[11px] font-black uppercase tracking-[0.25em] whitespace-nowrap">🔴 لائیو</span>
                    </div>
                    <div className="flex flex-row-reverse items-center gap-6">
                        {liveNews.slice(0, 5).map(item => (
                            <Link key={item.id} to={`/news/${item.id}`}
                                className="text-sm font-bold whitespace-nowrap hover:text-red-200 transition-colors border-l border-red-400 pl-6 last:border-0 last:pl-0">
                                {item.title}
                            </Link>
                        ))}
                    </div>
                    <Link to="/live" className="flex-shrink-0 border-r border-red-400 pr-4 text-[11px] font-black whitespace-nowrap hover:text-red-200 transition-colors">
                        سب دیکھیں →
                    </Link>
                </div>
            )}

            <div className="w-full mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12 mt-6 items-start">

                {/* === LEFT SIDEBAR COLUMN (4 Columns) - Sticky for RTL === */}
                <div className="lg:col-span-4 order-2 lg:order-1 self-start lg:sticky lg:top-[80px] max-h-screen overflow-y-auto pr-2 custom-scrollbar">
                    <HomeSidebar
                        topStories={heroTopStories}
                        offbeatItems={offbeatItems}
                    />
                </div>

                {/* === RIGHT CONTENT COLUMN (8 Columns) - Swapped for RTL === */}
                <div className="lg:col-span-8 flex flex-col order-1 lg:order-2">

                    {/* 1. Hero */}
                    {heroLeadStory && <HeroSection leadStory={heroLeadStory} />}

                    {/* 2. Articles & Essays (Moved UP) */}
                    <CategoryGridSection
                        category="مضامین اور مقالہ جات"
                        items={news.filter(n =>
                            n.category === 'مضامین اور مقالہ جات' ||
                            n.category === 'Articles & Essays'
                        )}
                        formatTime={formatTime}
                    />

                    {/* 3. Latest News (Moved DOWN) */}
                    <div className="mb-12">
                        <AdBlock placement="between_news" className="md:hidden mb-12" label="بریکنگ نیوز اشتہار" />
                        <LatestNewsSection items={latestNewsItems} />
                    </div>

                    {/* 4. Telangana Section */}
                    {telanganaFeature && (
                        <TelanganaSection
                            featured={telanganaFeature}
                            items={telanganaList}
                        />
                    )}

                    {/* 5. Regional (South) */}
                    <RegionalAndOffbeatSection regionalItems={regionalItems} />

                    {/* 6. India / Stats */}
                    <CategoryFeatureSection
                        tabs={['قومی', 'عالمی', 'علاقائی']}
                        allNews={news}
                        formatTime={formatTime}
                    />

                    <AdBlock placement="between_news" className="md:hidden mb-12" label="خصوصی اشتہار" />

                </div>

            </div>

            {/* === SPORTS & ENTERTAINMENT SECTION (Full Width Layout) === */}
            <div className="w-full bg-gray-50 py-12 mb-12 transition-colors border-y border-gray-100">
                <div className="w-full mx-auto px-4">
                    <CategoryGridSection
                        category="کھیل اور تفریح"
                        items={news.filter(n =>
                            n.category === 'کھیل اور تفریح' ||
                            n.category === 'Sports & Entertainment'
                        )}
                        formatTime={formatTime}
                    />
                </div>
            </div>

            {/* === AD BLOCK === */}
            <AdBlock className="mb-12" label="پریمیم بینر اشتہار" />

            {worldNews.length > 0 && (
                <div className="w-full mx-auto px-4 mb-12">
                    <NewsSection title="قومی اور عالمی" items={worldNews} />
                </div>
            )}

            <VideoSection items={news.filter(n =>
                n.section === 'Must Watch' ||
                n.section === 'لازمی دیکھیں'
            ).slice(0, 3).map(item => ({
                id: item.id,
                title: item.title,
                category: item.category,
                image: item.imageUrl || '',
                time: formatTime(item.createdAt)
            }))} />
        </div>
    );
}
