import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Search, Menu, Facebook, Instagram, X, ChevronRight, ChevronDown } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { collection, query, orderBy, onSnapshot, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SOCIAL_LINKS } from '../constants/socialLinks';
import { AdBlock } from './home/AdBlock';

interface CategoryDoc {
    id: string;
    name: string;
    subCategories: string[];
    order: number;
}

// Fallback categories for Urdu portal
const FALLBACK_CATEGORIES: CategoryDoc[] = [
    { id: 'f1', name: 'عالمی خبریں', subCategories: ['خاص خبریں', 'مڈل ایسٹ', 'بین الاقوامی', 'سفارت کاری'], order: 1 },
    { id: 'f2', name: 'قومی خبریں', subCategories: ['خاص خبریں', 'جنوبی ہند', 'سیاست', 'گورننس', 'ریاستیں'], order: 2 },
    { id: 'f3', name: 'حیدرآباد', subCategories: ['مقامی خبریں', 'جرائم', 'سیاست', 'تجارت', 'پریس نوٹس'], order: 3 },
    { id: 'f4', name: 'تلنگانہ', subCategories: ['مقامی خبریں', 'سیاست', 'ترقی', 'زراعت'], order: 4 },
    { id: 'f5', name: 'آندھرا پردیش', subCategories: ['مقامی خبریں', 'سیاست', 'ترقی', 'تجارت'], order: 5 },
    { id: 'f6', name: 'فوٹو گیلری', subCategories: ['خاص خبریں', 'سیاست', 'کھیل', 'تفریح', 'تقریبات'], order: 6 },
    { id: 'f7', name: 'ویڈیوز', subCategories: ['خبریں', 'تقریبات', 'انٹرویو', 'وائرل'], order: 7 },
    { id: 'f8', name: 'مضامین اور مقالہ جات', subCategories: ['اداریہ', 'تجزیہ', 'رائے', 'خصوصی رپورٹ'], order: 8 },
    { id: 'f9', name: 'کھیل اور تفریح', subCategories: ['کرکٹ', 'سینما', 'او ٹی ٹی', 'لائف اسٹائل'], order: 9 },
    { id: 'f10', name: 'جرائم اور حادثات', subCategories: ['مقامی جرائم', 'تحقیقات', 'سیکیورٹی', 'حادثات'], order: 10 },
];

// Photos and Videos stay as categories (admin, Must Watch strip) but are not shown in the top menu
const HIDDEN_IN_NAV = ['تصویریں', 'فوٹو گیلری', 'ویڈیوز', 'ویڈیو'];
const navOnly = (cats: CategoryDoc[]) => cats.filter(c => !HIDDEN_IN_NAV.includes(c.name));

export function Header() {
    const currentDate = format(new Date(), 'EEEE, MMMM do, yyyy');
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [categories, setCategories] = useState<CategoryDoc[]>([]);
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
    const [livePageEnabled, setLivePageEnabled] = useState(true);
    const navigate = useNavigate();
    const location = useLocation();

    // Fetch dynamic categories and configuration
    useEffect(() => {
        const unsubConfig = onSnapshot(doc(db, 'settings', 'live_config'), (snap) => {
            if (snap.exists()) {
                setLivePageEnabled(snap.data().livePageEnabled ?? true);
            }
        });

        const q = query(collection(db, 'categories_urdu'), orderBy('order', 'asc'));
        const unsubCats = onSnapshot(q, (snap) => {
            const cats = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as CategoryDoc[];
            setCategories(navOnly(cats.length > 0 ? cats : FALLBACK_CATEGORIES));
        }, (_err) => {
            setCategories(navOnly(FALLBACK_CATEGORIES));
        });

        return () => {
            unsubConfig();
            unsubCats();
        };
    }, []);

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Lock background scroll when menu is open
    useEffect(() => {
        if (isMenuOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isMenuOpen]);


    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
            setIsSearchOpen(false);
            setSearchQuery('');
        }
    };

    return (
        <>
            <header className={`sticky top-0 z-50 transition-all duration-300 ${isScrolled
                ? 'glass-effect border-b border-gray-200/50 shadow-lg'
                : 'bg-white border-b border-gray-100'
                }`} dir="rtl">

                {/* Search Overlay */}
                {isSearchOpen && (
                    <div className="absolute inset-0 z-50 bg-white flex items-center px-4 md:px-6">
                        <form onSubmit={handleSearch} className="w-full max-w-4xl mx-auto flex flex-row items-center gap-4">
                            <Search className="text-gray-400" size={24} />
                            <input
                                autoFocus
                                type="text"
                                placeholder="خبریں، موضوعات یا الفاظ تلاش کریں..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="flex-1 bg-transparent border-none outline-none text-xl md:text-3xl font-serif text-gray-900 text-right"
                            />
                            <button type="button" onClick={() => setIsSearchOpen(false)} className="p-2 text-gray-500 hover:text-primary transition-colors">
                                <X size={24} />
                            </button>
                        </form>
                    </div>
                )}

                {/* Top Bar */}
                {!isScrolled && (
                    <div className="hidden md:block border-b border-gray-100 py-2">
                        <div className="w-full mx-auto px-6 flex flex-row justify-between items-center text-[12px] font-bold text-gray-500">
                            <div className="flex flex-row gap-4 items-center">
                                <span>{currentDate}</span>
                                <span className="text-gray-300">|</span>
                                <a href="https://asrehazirenglish.vercel.app" target="_blank" rel="noreferrer" className="hover:text-primary transition-all font-black">English News</a>
                                <span className="text-gray-300">|</span>
                                <a href="https://asre-hazir-epaper.vercel.app?view=latest" target="_blank" rel="noreferrer" className="flex flex-row-reverse items-center gap-1.5 font-black text-primary">
                                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                                    ڈیجیٹل ایڈیشن
                                </a>
                            </div>
                            <div className="flex flex-row items-center gap-6">
                                <div className="flex flex-row gap-4 items-center text-gray-400">
                                    <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noreferrer" className="hover:text-blue-600 transition-colors" title="فیس بک">
                                        <Facebook size={14} />
                                    </a>
                                    <a href={SOCIAL_LINKS.x} target="_blank" rel="noreferrer" className="hover:text-black transition-colors" title="ایکس">
                                        <X size={14} />
                                    </a>
                                    <a href={SOCIAL_LINKS.instagram} target="_blank" rel="noreferrer" className="hover:text-pink-600 transition-colors" title="انسٹاگرام">
                                        <Instagram size={14} />
                                    </a>
                                    <a href={SOCIAL_LINKS.telegram} target="_blank" rel="noreferrer" className="hover:text-sky-500 transition-colors" title="ٹیلی گرام">
                                        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current"><path d="M11.944 0C5.352 0 0 5.352 0 12s5.352 12 12 12 12-5.352 12-12S18.536 0 11.944 0zm5.412 8.356l-1.84 8.704c-.14.624-.51.776-1.034.484l-2.8-2.064-1.352 1.304c-.148.148-.272.272-.56.272l.204-2.888 5.256-4.752c.228-.204-.048-.32-.348-.12l-6.496 4.092-2.8-.876c-.608-.192-.62-.608.128-.904l10.94-4.216c.504-.184.944.116.796.876z" /></svg>
                                    </a>
                                    <a href={SOCIAL_LINKS.whatsapp} target="_blank" rel="noreferrer" className="hover:text-green-500 transition-colors" title="واٹس ایپ چینل">
                                        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Main Branding */}
                <div className={`w-full mx-auto px-6 transition-all duration-300 ${isScrolled ? 'py-2 md:py-3' : 'py-3.5 md:py-10'}`}>
                    <div className="flex flex-row justify-between items-center relative gap-4">
                        {/* Hamburger - Right (RTL) */}
                        <button className="md:hidden p-2 -mr-2 text-gray-900 z-10" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                            <Menu size={24} />
                        </button>

                        {/* Logo — ALWAYS centered (absolute on all screens) */}
                        <Link to="/" className="absolute left-1/2 -translate-x-1/2 group transition-transform duration-300 active:scale-95">
                            <img
                                src="/images/asrehazirlogo.jpeg"
                                alt="عصرِ حاضر"
                                className={`${isScrolled ? 'h-8 md:h-12' : 'h-14 sm:h-18 md:h-24'} w-auto transition-all duration-300 object-contain`}
                            />
                        </Link>

                        {/* Start side (right in RTL): E-paper + English News */}
                        <div className="hidden md:flex flex-row items-center gap-3 z-10">
                            <a href="https://asre-hazir-epaper.vercel.app?view=latest" target="_blank" rel="noreferrer" className="inline-flex items-center justify-center h-10 min-w-[6.5rem] px-5 border-2 border-primary text-primary rounded-xl font-bold text-[14px] hover:bg-primary hover:text-white transition-all">ای پیپر</a>
                            <a href="https://asrehazirenglish.vercel.app" target="_blank" rel="noreferrer" className="inline-flex items-center justify-center h-10 min-w-[6.5rem] px-5 border-2 border-zinc-900 bg-zinc-900 text-white rounded-xl font-bold text-[14px] leading-none hover:bg-black transition-all">English News</a>
                        </div>

                        {/* End side (left in RTL): Search + Admin */}
                        <div className="flex flex-row items-center gap-2 md:gap-3 z-10">
                            <button
                                onClick={() => setIsSearchOpen(true)}
                                aria-label="تلاش"
                                className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-gray-500 hover:text-primary hover:bg-gray-50 transition-all"
                            >
                                <Search size={22} className="w-5 h-5 md:w-[22px] md:h-[22px]" />
                            </button>
                            <Link to="/login" className="hidden sm:inline-flex items-center justify-center h-10 min-w-[6.5rem] px-5 border-2 border-gray-100 bg-gray-100 text-gray-900 text-[14px] font-bold rounded-xl hover:bg-zinc-200 hover:border-zinc-200 transition-all">
                                ایڈمن
                            </Link>
                        </div>
                    </div>
                </div>


                {/* Header Ad Slot */}
                {!isScrolled && (
                    <div className="w-full max-w-7xl mx-auto px-6 mb-4">
                        <AdBlock placement="header" className="!my-0" label="ہیڈر اشتہار" />
                    </div>
                )}

                {/* Navigation - Standard RTL Flex */}
                <nav className={`w-full border-t border-gray-100 py-1 hidden md:block`}>
                    <ul className="flex flex-row flex-wrap items-center gap-x-0 gap-y-0 px-4">
                        {/* صفحہ اول (Home) */}
                        <li>
                            <Link to="/" className={`inline-block whitespace-nowrap px-2 xl:px-3 py-2 text-[15px] lg:text-[17px] font-bold hover:text-primary transition-colors relative group ${location.pathname === '/' ? 'text-primary border-primary' : 'text-gray-700'}`}>
                                صفحہ اول
                                <span className={`absolute bottom-0 right-0 h-0.5 transition-all duration-300 bg-primary ${location.pathname === '/' ? 'w-full' : 'w-0 group-hover:w-full'}`}></span>
                            </Link>
                        </li>
                        {livePageEnabled && (
                            <li>
                                <Link to="/live" className={`inline-block whitespace-nowrap px-2 xl:px-3 py-2 text-[15px] lg:text-[17px] font-bold hover:text-red-700 transition-colors relative group ${location.pathname === '/live' ? 'text-red-600' : 'text-red-500'}`}>
                                    <span className="flex flex-row-reverse items-center gap-1.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping flex-shrink-0"></span>
                                        لائیو
                                    </span>
                                    <span className={`absolute bottom-0 right-0 h-0.5 transition-all duration-300 bg-red-600 ${location.pathname === '/live' ? 'w-full' : 'w-0 group-hover:w-full'}`}></span>
                                </Link>
                            </li>
                        )}

                        {/* Dynamic Categories */}
                        {categories.map((cat) => (
                            <li
                                key={cat.id}
                                className="relative group"
                                onMouseEnter={() => setActiveDropdown(cat.id)}
                                onMouseLeave={() => setActiveDropdown(null)}
                            >
                                <Link
                                    to={`/category/${encodeURIComponent(cat.name)}`}
                                    className="whitespace-nowrap px-2 xl:px-3 py-2 text-[15px] lg:text-[17px] font-bold text-gray-700 hover:text-primary transition-colors flex flex-row items-center gap-1"
                                >
                                    {cat.name}
                                    {cat.subCategories && cat.subCategories.length > 0 && <ChevronDown size={14} className="mt-1" />}
                                    <span className="absolute bottom-0 right-0 w-0 h-0.5 transition-all duration-300 group-hover:w-full bg-primary"></span>
                                </Link>

                                {/* Dropdown - RTL position aligned to right */}
                                {cat.subCategories && cat.subCategories.length > 0 && activeDropdown === cat.id && (
                                    <div className="absolute top-full right-0 w-max min-w-[15rem] max-w-none pt-2 z-[100] animate-in fade-in slide-in-from-top-2 duration-200">
                                        <div className="bg-white border border-gray-100 shadow-2xl rounded-2xl overflow-hidden py-4 text-right">
                                            {cat.subCategories.map((sub, i) => (
                                                <Link
                                                    key={sub}
                                                    to={`/category/${encodeURIComponent(cat.name)}/${encodeURIComponent(sub)}`}
                                                    className={i === 0
                                                        ? "block whitespace-nowrap px-8 py-3 mb-1 text-[17px] font-black text-primary bg-primary/5 border-r-4 border-primary border-b border-b-gray-100 hover:bg-primary/10 transition-all"
                                                        : "block whitespace-nowrap px-8 py-3 text-[16px] font-bold text-gray-600 hover:text-primary hover:bg-gray-50 transition-all border-r-4 border-transparent hover:border-primary"}
                                                >
                                                    {sub}
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </li>
                        ))}

                        {/* Static Footer Links */}
                        <li>
                            <Link to="/about-us" className="inline-block whitespace-nowrap px-2 xl:px-3 py-2 text-[15px] lg:text-[17px] font-bold text-gray-700 hover:text-primary transition-colors relative group">
                                ہمارے بارے میں
                                <span className="absolute bottom-0 right-0 w-0 h-0.5 transition-all duration-300 group-hover:w-full bg-primary"></span>
                            </Link>
                        </li>
                    </ul>
                </nav>


            </header >

            {/* Mobile Sidebar Navigation */}
            {isMenuOpen && (
                <div className="fixed inset-0 z-[100] md:hidden">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsMenuOpen(false)} />
                    <div
                        className="fixed top-0 right-0 w-[85%] h-full bg-white shadow-2xl overflow-y-auto flex flex-col animate-in slide-in-from-right duration-300 text-right"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="p-6 flex flex-row justify-between items-center border-b border-gray-100 sticky top-0 bg-inherit z-10">
                            <h2 className="font-serif font-black text-3xl text-primary">فہرست</h2>
                            <button onClick={() => setIsMenuOpen(false)} className="p-2 text-gray-900 transition-transform active:rotate-90">
                                <X size={28} />
                            </button>
                        </div>

                        <div className="p-6 space-y-8 flex-1">
                            <div>
                                <span className="text-[12px] font-black uppercase tracking-[0.2em] text-gray-400 mb-4 block">اہم خبریں</span>
                                <ul className="flex flex-col gap-1">
                                    <li>
                                        <Link to="/" onClick={() => setIsMenuOpen(false)} className="block py-4 text-xl font-bold text-gray-900 border-b border-gray-50 underline decoration-gray-100 underline-offset-8">صفحہ اول</Link>
                                    </li>
                                    {livePageEnabled && (
                                        <li>
                                            <Link to="/live" onClick={() => setIsMenuOpen(false)} className="flex flex-row items-center justify-between py-4 text-xl font-bold text-red-600 border-b border-gray-50 underline decoration-red-100 underline-offset-8">
                                                لائیو خبریں
                                                <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
                                            </Link>
                                        </li>
                                    )}
                                    {categories.map((cat) => (
                                        <li key={cat.id} className="border-b border-gray-50 last:border-0 pb-2">
                                            <Link
                                                to={`/category/${encodeURIComponent(cat.name)}`}
                                                onClick={() => setIsMenuOpen(false)}
                                                className="block py-4 text-xl font-bold text-gray-900 hover:text-primary transition-all"
                                            >
                                                {cat.name}
                                            </Link>
                                            {cat.subCategories && cat.subCategories.length > 0 && (
                                                <ul className="pr-4 pb-2 flex flex-col gap-3">
                                                    {cat.subCategories.slice(0, 5).map((sub, i) => (
                                                        <li key={sub}>
                                                            <Link
                                                                to={`/category/${encodeURIComponent(cat.name)}/${encodeURIComponent(sub)}`}
                                                                onClick={() => setIsMenuOpen(false)}
                                                                className={i === 0 ? "text-[15px] font-black text-primary" : "text-sm font-bold text-gray-500 hover:text-primary"}
                                                            >
                                                                • {sub}
                                                            </Link>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>


                            {/* Quick Links Urdu Section */}
                            <div className="pt-6 border-t border-gray-100">
                                <span className="text-[12px] font-black uppercase tracking-[0.2em] text-gray-400 mb-4 block">فوری لنکس</span>
                                <ul className="flex flex-col gap-3">
                                    {[
                                        { name: 'انڈیا اپڈیٹس', path: '/national' },
                                        { name: 'حیدرآباد گائیڈ', path: '/deccan' },
                                        { name: 'کھیل اور فلم', path: '/sports-entertainment' },
                                        { name: 'جرائم کی رپورٹ', path: '/crime-accidents' }
                                    ].map((item, idx) => (
                                        <li key={idx}>
                                            <Link
                                                to={item.path}
                                                onClick={() => setIsMenuOpen(false)}
                                                className="flex flex-row items-center justify-between p-4 rounded-xl bg-gray-50 border border-transparent hover:border-primary/30 group transition-all"
                                            >
                                                <span className="text-lg font-bold text-gray-700 group-hover:text-primary">{item.name}</span>
                                                <ChevronRight size={18} className="rotate-180 text-gray-400 group-hover:text-primary" />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="pt-6">
                                {/* Portal Links for Mobile */}
                                <div className="grid grid-cols-2 gap-3 mb-4" dir="rtl">
                                    <a
                                        href="https://asre-hazir-epaper.vercel.app?view=latest"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center justify-center gap-2 border-2 border-primary text-primary py-4 font-bold text-lg rounded-2xl hover:bg-primary hover:text-white transition-all"
                                    >
                                        📰 ای پیپر
                                    </a>
                                    <a
                                        href="https://asrehazirenglish.vercel.app"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center justify-center bg-zinc-900 text-white py-4 font-bold text-lg rounded-2xl hover:bg-black transition-all"
                                    >
                                        English
                                    </a>
                                </div>
                                <Link
                                    to="/login"
                                    onClick={() => setIsMenuOpen(false)}
                                    className="block w-full text-center bg-primary text-white py-5 text-xl font-black rounded-2xl shadow-xl shadow-primary/20 active:scale-95 transition-all"
                                >
                                    ایڈمن لاگ ان
                                </Link>
                            </div>
                        </div>

                        <div className="mt-auto p-8 text-center border-t border-gray-50 bg-gray-50/50">
                            <p className="text-[12px] font-black text-gray-400 uppercase tracking-widest leading-relaxed">عصرِ حاضر ڈیسک © 2026<br />تمام حقوق محفوظ ہیں</p>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
