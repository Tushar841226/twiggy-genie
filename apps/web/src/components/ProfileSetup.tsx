
import { useState } from "react";
import type { FormEvent } from "react";
import {
  ChefHat,
  Leaf,
  Egg,
  Drumstick,
  ShieldCheck,
  MapPin,
  Wallet,
  ArrowRight,
  LoaderCircle,
  Sparkles,
} from "lucide-react";

import type {
  Diet,
  UserProfile,
} from "../types/index";

interface ProfileSetupProps {
  onComplete: (profile: UserProfile) => Promise<void>;
}

const DIETS = [
  {
    value: "veg",
    label: "Vegetarian",
    icon: Leaf,
  },
  {
    value: "jain",
    label: "Jain",
    icon: Leaf,
  },
  {
    value: "eggetarian",
    label: "Eggetarian",
    icon: Egg,
  },
  {
    value: "nonveg",
    label: "Non-Vegetarian",
    icon: Drumstick,
  },
] as const;

const ALLERGENS = [
  "peanuts",
  "dairy",
  "gluten",
  "soy",
  "eggs",
  "shellfish",
  "tree nuts",
  "sesame",
];

export default function ProfileSetup({
  onComplete,
}: ProfileSetupProps) {
  const [diet, setDiet] = useState<Diet>("veg");
  const [allergens, setAllergens] = useState<string[]>([]);
  const [city, setCity] = useState("Delhi");
  const [budget, setBudget] = useState(500);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleAllergen(allergen: string) {
    setAllergens((previous) =>
      previous.includes(allergen)
        ? previous.filter((item) => item !== allergen)
        : [...previous, allergen]
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (
      !city.trim() ||
      !Number.isFinite(budget) ||
      budget <= 0
    ) {
      setError("Please enter a valid city and budget.");
      return;
    }

    setLoading(true);

    try {
      await onComplete({
        diet,
        allergens,
        city: city.trim(),
        budget,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create your profile."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="profile-page">
      <section className="profile-card">
        <div className="profile-brand">
          <div className="brand-icon">
            <ChefHat size={32} />
          </div>

          <h1>Twiggy Genie</h1>

          <p>
            Your personal AI food ordering assistant
          </p>

          <span className="ai-label">
            <Sparkles size={14} />
            Powered by Gemini AI
          </span>
        </div>

        <form
          className="profile-form"
          onSubmit={handleSubmit}
        >
          <h2>Let's personalize your experience</h2>

          <div className="form-section">
            <label className="section-label">
              <Leaf size={18} />
              Dietary Preference
            </label>

            <div className="diet-grid">
              {DIETS.map((option) => {
                const Icon = option.icon;

                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={diet === option.value}
                    className={
                      `diet-option ${
                        diet === option.value
                          ? "selected"
                          : ""
                      }`
                    }
                    onClick={() => setDiet(option.value)}
                    disabled={loading}
                  >
                    <Icon size={22} />
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-section">
            <label className="section-label">
              <ShieldCheck size={18} />
              Food Allergies
            </label>

            <p className="field-description">
              Select ingredients you need to avoid.
            </p>

            <div className="allergen-grid">
              {ALLERGENS.map((allergen) => (
                <button
                  key={allergen}
                  type="button"
                  aria-pressed={
                    allergens.includes(allergen)
                  }
                  className={
                    `allergen-chip ${
                      allergens.includes(allergen)
                        ? "selected"
                        : ""
                    }`
                  }
                  onClick={() => toggleAllergen(allergen)}
                  disabled={loading}
                >
                  {allergen}
                </button>
              ))}
            </div>
          </div>

          <div className="form-section">
            <label
              className="section-label"
              htmlFor="city"
            >
              <MapPin size={18} />
              Your City
            </label>

            <input
              id="city"
              type="text"
              value={city}
              onChange={(event) =>
                setCity(event.target.value)
              }
              placeholder="Enter your city"
              required
              disabled={loading}
            />
          </div>

          <div className="form-section">
            <label
              className="section-label"
              htmlFor="budget"
            >
              <Wallet size={18} />
              Maximum Order Budget (₹)
            </label>

            <input
              id="budget"
              type="number"
              min={1}
              step={1}
              value={budget || ""}
              onChange={(event) =>
                setBudget(Number(event.target.value))
              }
              required
              disabled={loading}
            />

            <p className="field-description">
              Your budget includes food and delivery charges.
            </p>
          </div>

          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}

          <button
            className="primary-button"
            type="submit"
            disabled={loading}
          >
            {loading ? (
              <>
                <LoaderCircle
                  className="spinner"
                  size={20}
                />
                Setting up your profile...
              </>
            ) : (
              <>
                Start Ordering
                <ArrowRight size={20} />
              </>
            )}
          </button>

          <p className="profile-footer">
            Your preferences help Genie find suitable food
            within your budget.
          </p>
        </form>
      </section>
    </main>
  );
}