import { Link } from 'react-router-dom';
import { Facebook, X as XIcon, ChevronRight } from 'lucide-react';
import { SOCIAL_LINKS } from '../../constants/socialLinks';
import { AdBlock } from './AdBlock';

interface NewsItem {
    id: number | string;
    title: string;
    time: string;
    image?: string;
    category?: string;
    titleFont?: string;
    contentFont?: string;
}

interface SidebarProps {
    offbeatItems: NewsItem[];
    topStories?: NewsItem[];
}

export function Sidebar({ offbeatItems = [], topStories = [] }: SidebarProps) {
    // Use provided items without auto-duplication
    const gridOffbeat = offbeatItems.slice(0, 4);
    const finalTop = topStories.slice(0, 8);

    return (
        <div className="flex flex-col gap-8 w-full" dir="rtl">

            {/* خاص خبریں TOP STORIES — always visible */}
            {finalTop.length > 0 && (
                <div className="border border-gray-100 bg-white">
                    <div className="p-4 border-b border-gray-100 flex items-center gap-2">
                        <div className="w-1.5 h-4 bg-primary"></div>
                        <h2 className="text-secondary font-sans font-bold text-sm">خاص خبریں</h2>
                    </div>
                    <div>
                        {finalTop.map((story, idx) => (
                            <Link key={`${story.id}-${idx}`} to={`/news/${story.id}`} className="p-3 border-b border-gray-100 last:border-0 hover:bg-gray-50 cursor-pointer flex gap-3 group transition-colors block">
                                {story.image && (
                                    <div className="w-24 h-20 flex-shrink-0 bg-gray-100 relative overflow-hidden">
                                        <img
                                            src={story.image || "/api/placeholder/100/100"}
                                            alt={story.title}
                                            className="w-full h-full object-cover transition-opacity duration-300 group-hover:opacity-90"
                                        />
                                    </div>
                                )}
                                <div className="flex flex-col justify-center w-full text-right">
                                    <h4 className={`font-bold text-xs !leading-[2.2] text-gray-800 line-clamp-2 group-hover:text-accent transition-colors ${story.titleFont || 'font-serif'}`}>
                                        {story.title}
                                    </h4>
                                    <span className="text-[10px] text-gray-400 font-sans mt-1">{story.time}</span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            )}

            {/* Remaining sidebar content — scrollable if taller than viewport */}
            <div className="flex flex-col gap-8 max-h-[calc(100vh-100px)] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent pr-0.5">

                {/* 1. OFFBEAT BLOCK */}
                <div className="border border-gray-100 bg-white">
                    <div className="p-4 border-b border-gray-100 flex items-center gap-2">
                        <div className="w-1.5 h-4 bg-primary"></div>
                        <h2 className="text-secondary font-sans font-bold uppercase tracking-wider text-sm">عجیب و غریب</h2>
                    </div>

                    <div className="flex flex-col">
                        {gridOffbeat.map((item, idx) => (
                            <Link key={`${item.id}-${idx}`} to={`/news/${item.id}`} className="p-4 border-b border-gray-100 last:border-0 relative pr-8 hover:bg-gray-50 transition-colors cursor-pointer group block text-right">
                                <div className="absolute right-4 top-6 w-1.5 h-1.5 rounded-full bg-gray-300 group-hover:bg-accent transition-colors"></div>
                                <span className="text-[10px] text-gray-400 font-sans mb-1 block">{item.time}</span>
                                <h3 className={`font-bold text-sm !leading-[2.2] text-gray-800 line-clamp-2 group-hover:text-accent transition-colors ${item.titleFont || 'font-serif'}`}>
                                    {item.title}
                                </h3>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* 2. SOCIAL CARDS */}
                <div className="flex w-full h-[80px] overflow-hidden rounded-2xl">
                    <a
                        href={SOCIAL_LINKS.facebook}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 bg-[#1877F2] text-white flex flex-col items-center justify-center cursor-pointer hover:shadow-inner transition-all group"
                    >
                        <Facebook size={20} className="mb-1 group-hover:scale-110 transition-transform" />
                        <span className="font-bold text-[10px]">فیس بک</span>
                    </a>
                    <a
                        href={SOCIAL_LINKS.x}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 bg-[#000000] text-white flex flex-col items-center justify-center cursor-pointer hover:shadow-inner transition-all group border-r border-white/10"
                    >
                        <XIcon size={20} className="mb-1 group-hover:scale-110 transition-transform" />
                        <span className="font-bold text-[10px]">ایکس پر فالو کریں</span>
                    </a>
                </div>

                <AdBlock placement="sidebar" className="!my-0" label="سائیڈ بار اشتہار" />

                <div className="border border-gray-100 bg-white p-6 text-right">
                    <h3 className="text-secondary font-serif font-bold text-lg mb-6 border-b border-gray-100 pb-2">مزید جانیے</h3>
                    <ul className="flex flex-col gap-4">
                        {[
                            { name: 'عالمی خبریں', path: '/world' },
                            { name: 'قومی خبریں', path: '/national' },
                            { name: 'دکن نیوز', path: '/deccan' },
                            { name: 'مضامین اور مقالہ جات', path: '/articles-essays' },
                            { name: 'کھیل اور تفریح', path: '/sports-entertainment' },
                            { name: 'جرائم اور حادثات', path: '/crime-accidents' }
                        ].map((item, idx) => (
                            <li key={idx}>
                                <Link to={item.path} className="flex flex-row items-center justify-between group cursor-pointer">
                                    <span className="text-sm font-sans text-gray-600 group-hover:text-primary transition-colors">{item.name}</span>
                                    <ChevronRight size={16} className="text-gray-400 group-hover:text-primary transition-colors rotate-180" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

        </div>
    );
}
