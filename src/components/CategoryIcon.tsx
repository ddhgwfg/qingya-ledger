import {
  Briefcase,
  Bus,
  Coffee,
  Gamepad2,
  Gift,
  HeartPulse,
  Home,
  Package,
  ShoppingBag,
  Sparkles,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
} from 'lucide-react';
import type { CategoryIconName } from '../types/ledger';

interface CategoryIconProps {
  name: CategoryIconName;
  className?: string;
  strokeWidth?: number;
}

export function CategoryIcon({
  name,
  className = 'w-5 h-5',
  strokeWidth = 1.85,
}: CategoryIconProps) {
  const props = { className, strokeWidth, 'aria-hidden': true as const };
  switch (name) {
    case 'utensils':
      return <Utensils {...props} />;
    case 'coffee':
      return <Coffee {...props} />;
    case 'bus':
      return <Bus {...props} />;
    case 'shopping-bag':
      return <ShoppingBag {...props} />;
    case 'home':
      return <Home {...props} />;
    case 'gamepad-2':
      return <Gamepad2 {...props} />;
    case 'heart-pulse':
      return <HeartPulse {...props} />;
    case 'package':
      return <Package {...props} />;
    case 'wallet':
      return <Wallet {...props} />;
    case 'briefcase':
      return <Briefcase {...props} />;
    case 'gift':
      return <Gift {...props} />;
    case 'trending-up':
      return <TrendingUp {...props} />;
    case 'tag':
      return <Tag {...props} />;
    case 'sparkles':
    default:
      return <Sparkles {...props} />;
  }
}
