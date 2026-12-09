import React, { useState, useEffect, useRef } from 'react';
import { FaSearch, FaCalendarAlt, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import ExperienceCard from '../components/ExperienceCard';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { API_URL, resolveImageUrl } from '../config/api';

const DEFAULT_HERO_SLIDES = [
    {
        image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?ixlib=rb-4.0.3&auto=format&fit=crop&w=2940&q=80',
        title: 'Discover & book things to do'
    }
];

const Home = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [date, setDate] = useState('');
    const [desktopHeroSlides, setDesktopHeroSlides] = useState(DEFAULT_HERO_SLIDES);
    const [mobileHeroSlides, setMobileHeroSlides] = useState([]);
    const [isMobileView, setIsMobileView] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth < 768 : false
    );
    const [activeSlide, setActiveSlide] = useState(0);
    const [isHeroHovered, setIsHeroHovered] = useState(false);
    const [featuredExperiences, setFeaturedExperiences] = useState([]);
    const [destinations, setDestinations] = useState([]);
    const [attractions, setAttractions] = useState([]);
    const [testimonials, setTestimonials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [scrolled, setScrolled] = useState(false);
    const [mobileScrolled, setMobileScrolled] = useState(false);
    const navigate = useNavigate();
    const testimonialsRef = useRef(null);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 300);
            setMobileScrolled(window.scrollY > 120);
        };
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        const updateViewport = () => {
            setIsMobileView(window.innerWidth < 768);
        };
        updateViewport();
        window.addEventListener('resize', updateViewport);
        const mediaQuery = window.matchMedia('(max-width: 767px)');
        mediaQuery.addEventListener('change', updateViewport);
        return () => {
            window.removeEventListener('resize', updateViewport);
            mediaQuery.removeEventListener('change', updateViewport);
        };
    }, []);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const { data } = await axios.get(`${API_URL}/experiences?pageNumber=1&limit=8`);
                setFeaturedExperiences(data.experiences ? data.experiences : []);

                const [heroRes, mobileHeroRes, destRes, attrRes, testimonialRes] = await Promise.all([
                    axios.get(`${API_URL}/homepage/heroImages`),
                    axios.get(`${API_URL}/homepage/mobileHeroImages`),
                    axios.get(`${API_URL}/homepage/destinations`),
                    axios.get(`${API_URL}/homepage/attractions`),
                    axios.get(`${API_URL}/admin/testimonials`),
                ]);
                if (Array.isArray(heroRes.data) && heroRes.data.length > 0) {
                    setDesktopHeroSlides(heroRes.data);
                }
                if (Array.isArray(mobileHeroRes.data)) {
                    setMobileHeroSlides(mobileHeroRes.data);
                }
                setDestinations(destRes.data);
                setAttractions(attrRes.data);
                setTestimonials(testimonialRes.data.filter(t => t.isActive));
            } catch (error) {
                console.error('Error fetching homepage data:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const heroSlides = (isMobileView && mobileHeroSlides.length > 0) ? mobileHeroSlides : desktopHeroSlides;

    useEffect(() => {
        setActiveSlide(0);
    }, [isMobileView]);

    useEffect(() => {
        if (activeSlide >= heroSlides.length) {
            setActiveSlide(0);
        }
    }, [heroSlides.length, activeSlide]);

    useEffect(() => {
        if (heroSlides.length <= 1 || isHeroHovered) return undefined;
        const timer = setInterval(() => {
            setActiveSlide((prev) => (prev + 1) % heroSlides.length);
        }, 5000);
        return () => clearInterval(timer);
    }, [heroSlides.length, isHeroHovered]);

    const goToPrevSlide = () => {
        setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
    };

    const goToNextSlide = () => {
        setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    };

    const handleSearch = (e) => {
        e.preventDefault();
        navigate(`/experiences?keyword=${searchTerm}`);
    };

    const activeHeroTitle = (heroSlides[activeSlide]?.title || '').trim();
    const isUsingMobileSlides = isMobileView && mobileHeroSlides.length > 0;
    const isDesktopScrolled = !isMobileView && scrolled;

    return (
        <div className="pb-20 bg-white min-h-screen relative">
            {/* Hero Slider Section (in-flow container so sections below never overlap the slider) */}
            <div
                className={`relative w-full flex flex-col items-center justify-start overflow-hidden bg-gray-900 ${
                    isUsingMobileSlides
                        ? 'aspect-[4/5] min-h-[420px] max-h-[600px] pt-[120px] pb-16'
                        : 'min-h-[480px] sm:min-h-[540px] md:min-h-[600px] pt-[135px] sm:pt-[165px] md:pt-[200px] pb-[140px] md:pb-[270px]'
                }`}
                onMouseEnter={() => setIsHeroHovered(true)}
                onMouseLeave={() => setIsHeroHovered(false)}
            >
                <div
                    key={isUsingMobileSlides ? 'mobile-track' : 'desktop-track'}
                    className="absolute inset-0 flex h-full w-full transition-transform duration-700 ease-in-out"
                    style={{ transform: `translateX(-${activeSlide * 100}%)` }}
                >
                    {heroSlides.map((slide, idx) => (
                        <div key={`${isUsingMobileSlides ? 'm' : 'd'}-${idx}`} className="w-full h-full flex-shrink-0 relative bg-gray-900">
                            <img
                                src={resolveImageUrl(slide.image, DEFAULT_HERO_SLIDES[0].image)}
                                alt={slide.title || `Travel Hero ${idx + 1}`}
                                className="w-full h-full object-cover object-center select-none"
                                onError={(e) => { e.currentTarget.src = DEFAULT_HERO_SLIDES[0].image; }}
                            />
                        </div>
                    ))}
                </div>
                {activeHeroTitle && (
                    <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/30 to-black/50 pointer-events-none"></div>
                )}

                {/* Hero Content */}
                {activeHeroTitle && (
                    <div className="relative z-10 px-6 text-center w-full max-w-4xl mx-auto pointer-events-none">
                        <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight drop-shadow-lg leading-tight">
                            {activeHeroTitle}
                        </h1>
                    </div>
                )}

                {heroSlides.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={goToPrevSlide}
                            aria-label="Previous hero slide"
                            className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/35 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
                        >
                            <FaChevronLeft size={14} />
                        </button>
                        <button
                            type="button"
                            onClick={goToNextSlide}
                            aria-label="Next hero slide"
                            className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/35 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
                        >
                            <FaChevronRight size={14} />
                        </button>
                        <div className="absolute bottom-10 md:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                            {heroSlides.map((_, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setActiveSlide(idx)}
                                    aria-label={`Go to slide ${idx + 1}`}
                                    className={`h-2.5 rounded-full transition-all duration-300 ${idx === activeSlide ? 'w-7 bg-white' : 'w-2.5 bg-white/55 hover:bg-white/80'}`}
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>

            {/* Search Bar: stays on hero on desktop (sticky on scroll), and on small devices docks cleanly without sticking in the middle during scroll */}
            <div
                className={`relative md:sticky md:top-[8px] z-[60] -mt-8 md:-mt-[255px] mb-10 md:mb-[215px] w-full px-4 md:px-6 flex justify-center transition-all duration-300 ${
                    isMobileView && mobileScrolled ? 'opacity-0 pointer-events-none' : 'pointer-events-none'
                }`}
            >
                <div
                    className={`w-full transition-all duration-300 ease-in-out transform origin-top ${
                        isMobileView && mobileScrolled ? 'pointer-events-none' : 'pointer-events-auto'
                    } ${isDesktopScrolled ? 'max-w-xl scale-100' : 'max-w-3xl scale-100'}`}
                >
                    <form onSubmit={handleSearch} className={`bg-white rounded-3xl md:rounded-full flex flex-col md:flex-row items-center w-full transition-all duration-300 ${isDesktopScrolled ? 'p-1.5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.1)] border border-gray-100' : 'p-2 md:p-3 shadow-2xl hover:scale-[1.01]'}`}>
                        <div className={`flex-1 flex items-center w-full border-b md:border-b-0 md:border-r border-gray-200 transition-all ${isDesktopScrolled ? 'px-3 py-1.5' : 'px-4 py-3'}`}>
                            <FaSearch className={`text-gray-400 mr-3 ${isDesktopScrolled ? 'text-lg' : 'text-xl'}`} />
                            <input
                                type="text"
                                placeholder="Where are you going?"
                                className={`w-full outline-none text-gray-700 placeholder-gray-400 transition-all ${isDesktopScrolled ? 'text-base' : 'text-lg'}`}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className={`flex-1 flex items-center w-full transition-all ${isDesktopScrolled ? 'px-3 py-1.5' : 'px-4 py-3'}`}>
                            <FaCalendarAlt className={`text-gray-400 mr-3 ${isDesktopScrolled ? 'text-lg' : 'text-xl'}`} />
                            <input
                                type="date"
                                className={`w-full outline-none text-gray-700 bg-transparent transition-all ${isDesktopScrolled ? 'text-base' : 'text-lg'}`}
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                            />
                        </div>
                        <button type="submit" className={`bg-primary hover:bg-red-600 text-white font-bold rounded-2xl md:rounded-full transition-all m-1 w-full md:w-auto shadow-md ${isDesktopScrolled ? 'text-sm px-6 py-2' : 'text-lg px-8 py-3'}`}>
                            Search
                        </button>
                    </form>
                </div>
            </div>

            {/* Things to do section */}
            <div className="max-w-[1240px] mx-auto px-4 md:px-8 mb-16 relative z-10">
                <h2 className="text-2xl md:text-3xl font-bold text-[#1a2b49] mb-6">Things to do wherever you're going</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    {destinations.map(dest => (
                        <Link to={`/experiences?keyword=${encodeURIComponent(dest.city)}`} key={dest.city} className="group cursor-pointer block">
                            <div className="relative aspect-square rounded-xl overflow-hidden mb-3">
                                <img
                                    src={dest.image}
                                    alt={dest.city}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                            </div>
                            <h3 className="text-[#1a2b49] font-bold text-lg leading-tight">{dest.city}</h3>
                        </Link>
                    ))}
                </div>
            </div>

            {/* Attractions section */}
            <div className="max-w-[1240px] mx-auto px-4 md:px-8 mb-16 relative z-10">
                <div className="flex justify-between items-end mb-6">
                    <h2 className="text-2xl md:text-3xl font-bold text-[#1a2b49]">Attractions you can't miss</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {attractions.map((attr, idx) => (
                        <Link to={`/experiences?keyword=${encodeURIComponent(attr.title)}`} key={idx} className={`group cursor-pointer block${idx === attractions.length - 1 ? ' relative' : ''}`}>
                            <div className="relative h-48 md:h-56 rounded-xl overflow-hidden mb-3">
                                <img src={attr.image} alt={attr.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                {idx === attractions.length - 1 && (
                                    <button className="absolute right-4 top-1/2 -translate-y-1/2 bg-white rounded-full p-2 shadow-md hover:bg-gray-50 transition-colors z-10 hidden md:flex items-center justify-center w-10 h-10 border border-gray-200">
                                        <span className="text-[#0071eb] text-xl font-bold">›</span>
                                    </button>
                                )}
                            </div>
                            <h3 className="text-[#1a2b49] font-bold text-lg leading-tight">{attr.title}</h3>
                            <p className="text-gray-500 text-sm mt-1">{attr.activities} activities</p>
                        </Link>
                    ))}
                </div>
            </div>

            {/* ── Testimonials ── dark navy, exact same design as original, now DYNAMIC */}
            {testimonials.length > 0 && (
                <div className="max-w-[1240px] mx-auto px-4 md:px-8 mb-16 relative z-10">
                    <div className="bg-[#1a2b49] rounded-2xl p-6 md:p-8">
                        <h2 className="text-xl md:text-2xl font-bold text-white mb-6">
                            Trusted by millions of travelers around the world
                        </h2>

                        <div className="relative">
                            {/* Left Arrow */}
                            <button
                                onClick={() => testimonialsRef.current?.scrollBy({ left: -280, behavior: 'smooth' })}
                                className="absolute -left-4 top-1/2 -translate-y-1/2 bg-white rounded-full shadow-md hover:bg-gray-50 transition-colors z-10 hidden lg:flex items-center justify-center w-10 h-10 border border-gray-200"
                            >
                                <span className="text-[#0071eb] text-xl font-bold">‹</span>
                            </button>

                            {/* Right Arrow */}
                            <button
                                onClick={() => testimonialsRef.current?.scrollBy({ left: 280, behavior: 'smooth' })}
                                className="absolute -right-4 top-1/2 -translate-y-1/2 bg-white rounded-full shadow-md hover:bg-gray-50 transition-colors z-10 hidden lg:flex items-center justify-center w-10 h-10 border border-gray-200"
                            >
                                <span className="text-[#0071eb] text-xl font-bold">›</span>
                            </button>

                            {/* Scrollable track */}
                            <div
                                ref={testimonialsRef}
                                className="flex gap-4 overflow-x-auto pb-1"
                                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                            >
                                {testimonials.map(t => {
                                    const palette = ['#ff5a5f', '#ff7a3d', '#00a699', '#0071eb', '#7c3aed', '#db2777'];
                                    const color = palette[t.name.charCodeAt(0) % palette.length];
                                    return (
                                        <div key={t._id} className="min-w-[260px] max-w-[260px] bg-white rounded-xl p-5 text-gray-900 flex flex-col">
                                            {/* Experience title */}
                                            <p className="text-sm font-bold line-clamp-2 mb-3 text-[#1a2b49]">
                                                {t.experienceTitle || 'Travel Experience'}
                                            </p>

                                            {/* Stars */}
                                            <div className="flex mb-4">
                                                {[1, 2, 3, 4, 5].map(s => (
                                                    <svg key={s} className={`w-4 h-4 ${s <= t.rating ? 'text-[#1a2b49]' : 'text-gray-200'} fill-current`} viewBox="0 0 24 24">
                                                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                                    </svg>
                                                ))}
                                            </div>

                                            {/* Avatar + name */}
                                            <div className="flex items-center gap-3 mb-4">
                                                <div
                                                    className="w-10 h-10 rounded-full text-white flex items-center justify-center font-bold text-lg flex-shrink-0"
                                                    style={{ backgroundColor: color }}
                                                >
                                                    {t.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold">{t.name}</p>
                                                    <p className="text-xs text-gray-500">
                                                        {t.location && `${t.location} · `}
                                                        {new Date(t.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                                                        {t.isVerified && ' • Verified booking'}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Comment */}
                                            <p className="text-sm text-gray-700 flex-grow line-clamp-4">{t.comment}</p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Top Rated Experiences */}
            <div className="max-w-[1240px] mx-auto px-4 md:px-8 mt-16">
                <div className="flex flex-wrap gap-4 justify-between items-end mb-8">
                    <div>
                        <h2 className="text-3xl font-bold text-gray-900 mb-2">Top Rated Experiences</h2>
                        <p className="text-gray-500">Unforgettable activities for your next trip</p>
                    </div>
                    <Link to="/experiences" className="text-primary font-bold hover:text-red-600 transition-colors flex items-center gap-1">
                        See all <span className="text-xl">›</span>
                    </Link>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[1, 2, 3, 4].map(n => (
                            <div key={n} className="bg-white rounded-xl h-80 animate-pulse shadow-sm"></div>
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {featuredExperiences.length > 0 ? (
                            featuredExperiences.map(exp => (
                                <ExperienceCard key={exp._id} experience={exp} />
                            ))
                        ) : (
                            <div className="col-span-full py-12 text-center">
                                <p className="text-gray-500 text-lg">No experiences available at the moment.</p>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Popular Destinations */}
            <div className="max-w-[1240px] mx-auto px-4 md:px-8 mt-20 mb-12">
                <h2 className="text-3xl font-bold text-gray-900 mb-8">Popular Destinations</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    {destinations.length > 0 ? (
                        destinations.slice(0, 6).map(dest => (
                            <Link to={`/experiences?keyword=${dest.city}`} key={dest.city} className="relative aspect-square rounded-xl overflow-hidden group cursor-pointer block shadow-sm">
                                <img
                                    src={dest.image ? (dest.image.startsWith('http') ? dest.image : `${API_URL.replace('/api', '')}${dest.image}`) : `https://images.pexels.com/photos/417074/pexels-photo-417074.jpeg?auto=compress&cs=tinysrgb&w=800`}
                                    alt={dest.city}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                    onError={(e) => e.target.src = 'https://images.pexels.com/photos/417074/pexels-photo-417074.jpeg?auto=compress&cs=tinysrgb&w=800'}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-4">
                                    <h3 className="text-white font-bold text-lg">{dest.city}</h3>
                                    <span className="text-white/80 text-xs mt-1">{dest.count} Activities</span>
                                </div>
                            </Link>
                        ))
                    ) : (
                        [1, 2, 3, 4, 5, 6].map(n => (
                            <div key={n} className="aspect-square bg-gray-200 rounded-xl animate-pulse"></div>
                        ))
                    )}
                </div>
            </div>

            {/* Footer links moved to Footer.jsx */}
        </div>
    );
};

export default Home;
