"use client";

import { Check, Monitor, Moon, Palette, Sun } from "lucide-react";
import {
  useThemePreference,
  type ThemePreference,
} from "@/components/layout/theme-provider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const themeOptions: Array<{
  value: ThemePreference;
  label: string;
  description: string;
  icon: typeof Sun;
}> = [
  {
    value: "light",
    label: "Light",
    description: "A bright, clear workspace",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Comfortable in low light",
    icon: Moon,
  },
  {
    value: "system",
    label: "System",
    description: "Follow your device setting",
    icon: Monitor,
  },
];

export function ThemePreferenceCard() {
  const { preference, setPreference } = useThemePreference();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[#0F766E]" />
          Appearance
        </CardTitle>
        <CardDescription>
          Choose how UniKate looks on this device.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          role="radiogroup"
          aria-label="Theme preference"
          className="grid gap-3 sm:grid-cols-3"
        >
          {themeOptions.map(({ value, label, description, icon: Icon }) => {
            const selected = preference === value;
            return (
              <label
                key={value}
                className={`relative flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors focus-within:outline-none focus-within:ring-2 focus-within:ring-[#0F766E] focus-within:ring-offset-2 ${
                  selected
                    ? "border-[#9BCFC4] bg-[#E6F4F1]"
                    : "border-[#E6E8EC] bg-white hover:bg-[#F7F8FA]"
                }`}
              >
                <input
                  type="radio"
                  name="themePreference"
                  value={value}
                  checked={selected}
                  onChange={() => setPreference(value)}
                  className="sr-only"
                />
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    selected
                      ? "bg-[#D9F0EA] text-[#0F766E]"
                      : "bg-[#F1F5F9] text-[#5B616E]"
                  }`}
                >
                  <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[#12131A]">
                    {label}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-[#5B616E]">
                    {description}
                  </span>
                </span>
                {selected ? (
                  <Check
                    aria-hidden="true"
                    className="absolute right-3 top-3 h-4 w-4 text-[#0F766E]"
                  />
                ) : null}
              </label>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-[#5B616E]" aria-live="polite">
          Theme preference is saved on this device.
        </p>
      </CardContent>
    </Card>
  );
}
