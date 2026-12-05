import type { LucideIcon } from "lucide-react-native";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ArrowLeftRight from "lucide-react-native/icons/arrow-left-right";
import ArrowUpDown from "lucide-react-native/icons/arrow-up-down";
import BadgeCheck from "lucide-react-native/icons/badge-check";
import Banknote from "lucide-react-native/icons/banknote";
import BanknoteArrowDown from "lucide-react-native/icons/banknote-arrow-down";
import BanknoteArrowUp from "lucide-react-native/icons/banknote-arrow-up";
import Bell from "lucide-react-native/icons/bell";
import Calculator from "lucide-react-native/icons/calculator";
import Calendar from "lucide-react-native/icons/calendar";
import CalendarClock from "lucide-react-native/icons/calendar-clock";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import CalendarRange from "lucide-react-native/icons/calendar-range";
import Camera from "lucide-react-native/icons/camera";
import ChartColumnIncreasing from "lucide-react-native/icons/chart-column-increasing";
import ChartPie from "lucide-react-native/icons/chart-pie";
import Check from "lucide-react-native/icons/check";
import CheckCheck from "lucide-react-native/icons/check-check";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import ChevronUp from "lucide-react-native/icons/chevron-up";
import Circle from "lucide-react-native/icons/circle";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import CircleCheck from "lucide-react-native/icons/circle-check";
import CirclePause from "lucide-react-native/icons/circle-pause";
import Clock from "lucide-react-native/icons/clock";
import CloudOff from "lucide-react-native/icons/cloud-off";
import Delete from "lucide-react-native/icons/delete";
import Eraser from "lucide-react-native/icons/eraser";
import Eye from "lucide-react-native/icons/eye";
import EyeOff from "lucide-react-native/icons/eye-off";
import FileText from "lucide-react-native/icons/file-text";
import HandCoins from "lucide-react-native/icons/hand-coins";
import ImageIcon from "lucide-react-native/icons/image";
import Images from "lucide-react-native/icons/images";
import Info from "lucide-react-native/icons/info";
import LayoutDashboard from "lucide-react-native/icons/layout-dashboard";
import LayoutGrid from "lucide-react-native/icons/layout-grid";
import LifeBuoy from "lucide-react-native/icons/life-buoy";
import Lock from "lucide-react-native/icons/lock";
import LockOpen from "lucide-react-native/icons/lock-open";
import LogOut from "lucide-react-native/icons/log-out";
import MapPin from "lucide-react-native/icons/map-pin";
import Maximize2 from "lucide-react-native/icons/maximize-2";
import MessageCircle from "lucide-react-native/icons/message-circle";
import Moon from "lucide-react-native/icons/moon";
import Motorbike from "lucide-react-native/icons/motorbike";
import MoveRight from "lucide-react-native/icons/move-right";
import Percent from "lucide-react-native/icons/percent";
import Phone from "lucide-react-native/icons/phone";
import PiggyBank from "lucide-react-native/icons/piggy-bank";
import Plus from "lucide-react-native/icons/plus";
import ReceiptText from "lucide-react-native/icons/receipt-text";
import RefreshCw from "lucide-react-native/icons/refresh-cw";
import Repeat from "lucide-react-native/icons/repeat";
import Scissors from "lucide-react-native/icons/scissors";
import Search from "lucide-react-native/icons/search";
import SearchX from "lucide-react-native/icons/search-x";
import Settings from "lucide-react-native/icons/settings";
import Smartphone from "lucide-react-native/icons/smartphone";
import TrendingDown from "lucide-react-native/icons/trending-down";
import TrendingUp from "lucide-react-native/icons/trending-up";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import UserPlus from "lucide-react-native/icons/user-plus";
import UserRound from "lucide-react-native/icons/user-round";
import UserRoundCheck from "lucide-react-native/icons/user-round-check";
import UserRoundPlus from "lucide-react-native/icons/user-round-plus";
import Users from "lucide-react-native/icons/users";
import UsersRound from "lucide-react-native/icons/users-round";
import Vibrate from "lucide-react-native/icons/vibrate";
import Wallet from "lucide-react-native/icons/wallet";
import X from "lucide-react-native/icons/x";

/**
 * IKON HP = Lucide (sama dengan web bos, shadcn/ui) — keputusan pemilik 27 Okt
 * 2026. Impor PER IKON (`lucide-react-native/icons/<nama>`), bukan dari akar
 * paket: Metro tidak membuang ikon tak terpakai, impor akar membawa ±1.600
 * ikon (+2 MB bundel / OTA). Nama = nama Lucide (lucide.dev/icons). Ikon
 * baru: impor lalu tambahkan di peta ini.
 */
export const IKON = {
  eraser: Eraser,
  eye: Eye,
  calendar: Calendar,
  "calendar-clock": CalendarClock,
  "calendar-days": CalendarDays,
  "calendar-range": CalendarRange,
  "receipt-text": ReceiptText,
  "user-round": UserRound,
  "user-round-check": UserRoundCheck,
  "user-round-plus": UserRoundPlus,
  camera: Camera,
  "chart-column-increasing": ChartColumnIncreasing,
  "chart-pie": ChartPie,
  "circle-pause": CirclePause,
  "user-plus": UserPlus,
  "trending-up": TrendingUp,
  "trending-down": TrendingDown,
  lock: Lock,
  "search-x": SearchX,
  "hand-coins": HandCoins,
  "arrow-left": ArrowLeft,
  "arrow-left-right": ArrowLeftRight,
  "arrow-up-down": ArrowUpDown,
  delete: Delete,
  "badge-check": BadgeCheck,
  banknote: Banknote,
  "banknote-arrow-down": BanknoteArrowDown,
  "banknote-arrow-up": BanknoteArrowUp,
  bell: Bell,
  calculator: Calculator,
  check: Check,
  "check-check": CheckCheck,
  "chevron-down": ChevronDown,
  "chevron-right": ChevronRight,
  "chevron-up": ChevronUp,
  "move-right": MoveRight,
  circle: Circle,
  "circle-alert": CircleAlert,
  "circle-check": CircleCheck,
  "users-round": UsersRound,
  clock: Clock,
  "cloud-off": CloudOff,
  "eye-off": EyeOff,
  "file-text": FileText,
  "layout-dashboard": LayoutDashboard,
  image: ImageIcon,
  images: Images,
  "log-out": LogOut,
  "map-pin": MapPin,
  "maximize-2": Maximize2,
  "message-circle": MessageCircle,
  moon: Moon,
  phone: Phone,
  "piggy-bank": PiggyBank,
  plus: Plus,
  "refresh-cw": RefreshCw,
  repeat: Repeat,
  search: Search,
  settings: Settings,
  "triangle-alert": TriangleAlert,
  users: Users,
  wallet: Wallet,
  x: X,
  info: Info,
  "life-buoy": LifeBuoy,
  "lock-open": LockOpen,
  smartphone: Smartphone,
  vibrate: Vibrate,
  "layout-grid": LayoutGrid,
  motorbike: Motorbike,
  percent: Percent,
  scissors: Scissors,
} as const satisfies Record<string, LucideIcon>;

export type NamaIkon = keyof typeof IKON;
