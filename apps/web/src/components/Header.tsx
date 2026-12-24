
import {
  ChefHat,
  Sparkles,
  MapPin,
  Wallet,
  Leaf,
  RotateCcw,
  LogOut,
  ShoppingCart,
} from "lucide-react";

import type { UserProfile } from "../types/index";

interface HeaderProps {
  profile: UserProfile;
  cartCount: number;
  onResetChat: () => void;
  onLogout: () => void;
  onToggleCart: () => void;
  disabled?: boolean;
}

const DIET_LABELS = {
  veg: "Vegetarian",
  jain: "Jain",
  eggetarian: "Eggetarian",
  nonveg: "Non-Vegetarian",
};

export default function Header({
  profile,
  cartCount,
  onResetChat,
  onLogout,
  onToggleCart,
  disabled = false,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-main">
        <div className="header-brand">
          <div className="header-logo">
            <ChefHat size={28} />
          </div>

          <div>
            <h1>Twiggy Genie</h1>

            <p>
              <Sparkles size={13} />
              AI Food Ordering Assistant
            </p>
          </div>
        </div>

        <div className="header-actions">
          <button
            className="icon-button cart-toggle"
            onClick={onToggleCart}
            title="View cart"
            aria-label={`View cart, ${cartCount} items`}
          >
            <ShoppingCart size={21} />

            {cartCount > 0 && (
              <span className="cart-count">
                {cartCount}
              </span>
            )}
          </button>

          <button
            className="icon-button"
            onClick={onResetChat}
            disabled={disabled}
            title="New conversation"
            aria-label="New conversation"
          >
            <RotateCcw size={20} />
          </button>

          <button
            className="icon-button"
            onClick={onLogout}
            disabled={disabled}
            title="Change profile"
            aria-label="Change profile"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>

      <div className="profile-summary">
        <span className="profile-badge">
          <Leaf size={14} />
          {DIET_LABELS[profile.diet]}
        </span>

        <span className="profile-badge">
          <MapPin size={14} />
          {profile.city}
        </span>

        <span className="profile-badge">
          <Wallet size={14} />
          Budget ₹{profile.budget}
        </span>

        {profile.allergens.length > 0 && (
          <span className="profile-badge allergy-badge">
            Avoid: {profile.allergens.join(", ")}
          </span>
        )}
      </div>
    </header>
  );
}
