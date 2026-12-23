import {
  Home, Building2, GraduationCap, Users, Newspaper, Image as ImageIcon, Info, BookOpen, PenTool, Landmark, Target, MessageSquare,
  Network, School, Handshake, ScrollText, Globe, Trophy, Calendar, Medal, Flag, Sparkles, Megaphone, MessageSquareWarning,
  ConciergeBell, HelpCircle, BookUser, FileSearch, Download, Link2, Radio, ClipboardList, Library, Upload, Video, FileText, Stamp,
  ShieldCheck, Search, Menu, X, ChevronDown, ChevronRight, ChevronLeft, ArrowRight, ArrowUpRight, ArrowLeft, Bell, LogOut, LayoutDashboard,
  Settings, Circle, Clock, MapPin, Phone, Mail, Send, CheckCircle2, AlertTriangle, AlertCircle, Lock, Eye, EyeOff, Plus, Pencil, Trash2,
  RefreshCw, Filter, ExternalLink, Copy, Share2, Star, Heart, User, UserPlus, UserCheck, BarChart3, Database, FolderOpen, ImagePlus,
  ListChecks, Layers, Palette, KeyRound, Activity, PanelLeft, MoreVertical, Save, Check, Loader2, PlayCircle, Quote, Hash, Tag, Inbox, FilePlus2, CalendarDays, SquarePen, MonitorSmartphone, Wifi, CircleHelp, Moon, Sun, Pause, Navigation, MessageCircle, Accessibility, Droplets, ToggleLeft,
} from 'lucide-react';

const MAP: Record<string, any> = {
  home: Home, building: Building2, 'graduation-cap': GraduationCap, users: Users, newspaper: Newspaper, image: ImageIcon, info: Info,
  'book-open': BookOpen, 'pen-tool': PenTool, landmark: Landmark, target: Target, 'message-square': MessageSquare, network: Network,
  school: School, handshake: Handshake, 'scroll-text': ScrollText, globe: Globe, trophy: Trophy, calendar: Calendar, medal: Medal,
  flag: Flag, sparkles: Sparkles, megaphone: Megaphone, 'message-square-warning': MessageSquareWarning, 'concierge-bell': ConciergeBell,
  'help-circle': HelpCircle, 'book-user': BookUser, 'file-search': FileSearch, download: Download, link: Link2, radio: Radio,
  'clipboard-list': ClipboardList, library: Library, upload: Upload, video: Video, 'file-text': FileText, stamp: Stamp,
  'shield-check': ShieldCheck, search: Search, menu: Menu, x: X, 'chevron-down': ChevronDown, 'chevron-right': ChevronRight,
  'chevron-left': ChevronLeft, 'arrow-right': ArrowRight, 'arrow-up-right': ArrowUpRight, 'arrow-left': ArrowLeft, bell: Bell,
  'log-out': LogOut, dashboard: LayoutDashboard, settings: Settings, clock: Clock, 'map-pin': MapPin, phone: Phone, mail: Mail,
  send: Send, check: CheckCircle2, warning: AlertTriangle, error: AlertCircle, lock: Lock, eye: Eye, 'eye-off': EyeOff, plus: Plus,
  pencil: Pencil, trash: Trash2, refresh: RefreshCw, filter: Filter, 'external-link': ExternalLink, copy: Copy, share: Share2,
  star: Star, heart: Heart, user: User, 'user-plus': UserPlus, 'user-check': UserCheck, chart: BarChart3, database: Database,
  folder: FolderOpen, 'image-plus': ImagePlus, list: ListChecks, layers: Layers, palette: Palette, key: KeyRound, activity: Activity,
  panel: PanelLeft, save: Save, loader: Loader2, play: PlayCircle, quote: Quote, hash: Hash, tag: Tag, inbox: Inbox,
  'file-plus': FilePlus2, 'calendar-days': CalendarDays, 'square-pen': SquarePen, monitor: MonitorSmartphone, wifi: Wifi, moon: Moon, sun: Sun, pause: Pause,
  navigation: Navigation, 'message-circle': MessageCircle, accessibility: Accessibility, droplets: Droplets, toggle: ToggleLeft,
  'brand-instagram': BrandInstagram, 'brand-facebook': BrandFacebook, 'brand-youtube': BrandYoutube,
  'brand-tiktok': BrandTiktok, 'brand-x': BrandX,
};

export default function Icon({ name, className = 'h-5 w-5', strokeWidth = 1.75 }: { name?: string | null; className?: string; strokeWidth?: number }) {
  const Cmp = (name && MAP[name]) || Circle;
  return <Cmp className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}

// Ikon merek media sosial (SVG inline — lucide-react tidak menyediakan TikTok/X).
type BrandProps = { className?: string; strokeWidth?: number };
const brandBase = (className?: string) => ({ className, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true } as const);

function BrandInstagram({ className }: BrandProps) {
  return (
    <svg {...brandBase(className)}>
      <path d="M12 2.2c3.2 0 3.58.01 4.85.07 1.17.05 1.97.24 2.67.51.72.28 1.33.66 1.94 1.27.61.6.99 1.21 1.27 1.94.27.7.46 1.5.51 2.67.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.24 1.97-.51 2.67-.28.72-.66 1.33-1.27 1.94-.6.61-1.21.99-1.94 1.27-.7.27-1.5.46-2.67.51-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.97-.24-2.67-.51a5.4 5.4 0 0 1-1.94-1.27 5.4 5.4 0 0 1-1.27-1.94c-.27-.7-.46-1.5-.51-2.67C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85c.05-1.17.24-1.97.51-2.67.28-.72.66-1.33 1.27-1.94A5.4 5.4 0 0 1 5.99 1.27c.7-.27 1.5-.46 2.67-.51C9.93 2.21 10.31 2.2 12 2.2Zm0 1.8c-3.15 0-3.5.01-4.74.07-.94.04-1.45.2-1.79.33-.45.17-.77.38-1.11.72-.34.34-.55.66-.72 1.11-.13.34-.29.85-.33 1.79C3.25 8.26 3.24 8.6 3.24 12s.01 3.74.07 4.98c.04.94.2 1.45.33 1.79.17.45.38.77.72 1.11.34.34.66.55 1.11.72.34.13.85.29 1.79.33 1.24.06 1.59.07 4.74.07s3.5-.01 4.74-.07c.94-.04 1.45-.2 1.79-.33.45-.17.77-.38 1.11-.72.34-.34.55-.66.72-1.11.13-.34.29-.85.33-1.79.06-1.24.07-1.59.07-4.98s-.01-3.74-.07-4.98c-.04-.94-.2-1.45-.33-1.79a2.97 2.97 0 0 0-.72-1.11 2.97 2.97 0 0 0-1.11-.72c-.34-.13-.85-.29-1.79-.33C15.5 4.01 15.15 4 12 4Zm0 3.06a4.94 4.94 0 1 1 0 9.88 4.94 4.94 0 0 1 0-9.88Zm0 1.8a3.14 3.14 0 1 0 0 6.28 3.14 3.14 0 0 0 0-6.28Zm5.16-3.05a1.15 1.15 0 1 1 0 2.31 1.15 1.15 0 0 1 0-2.31Z" />
    </svg>
  );
}

function BrandFacebook({ className }: BrandProps) {
  return (
    <svg {...brandBase(className)}>
      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.52 1.5-3.91 3.77-3.91 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.44 2.9h-2.34V22c4.78-.76 8.45-4.92 8.45-9.94Z" />
    </svg>
  );
}

function BrandYoutube({ className }: BrandProps) {
  return (
    <svg {...brandBase(className)}>
      <path d="M21.58 7.19a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.82.42a2.5 2.5 0 0 0-1.76 1.77C2 8.77 2 12 2 12s0 3.23.42 4.81a2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.82-.42a2.5 2.5 0 0 0 1.76-1.77C22 15.23 22 12 22 12s0-3.23-.42-4.81ZM10 15.5v-7l5.5 3.5-5.5 3.5Z" />
    </svg>
  );
}

function BrandTiktok({ className }: BrandProps) {
  return (
    <svg {...brandBase(className)}>
      <path d="M16.6 2h-3.1v13.6a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6.04.88.12V9.6a6.1 6.1 0 1 0 5.12 6.02V8.4a7.3 7.3 0 0 0 4.06 1.23V6.53A4.53 4.53 0 0 1 16.6 2Z" />
    </svg>
  );
}

function BrandX({ className }: BrandProps) {
  return (
    <svg {...brandBase(className)}>
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
    </svg>
  );
}
