import { ArrowUpRight } from "lucide-react";

type HeroStatsProps = {
  city: string;
  state: string;
  country: string;
};

export default function HeroStats({
  city,
  state,
  country,
}: HeroStatsProps) {
  const stats = [
    {
      value: city,
      label: `Based in ${state}`,
    },
    {
      value: country,
      label: "Serving Businesses Across India",
    },
    {
      value: "Beyond",
      label: "Remote International Projects",
    },
  ];

  return (
    <div



      className="grid border-y border-[#202020] sm:grid-cols-3"
    >
      {stats.map((stat, index) => (
        <div
          key={stat.label}
          className={[
            "group flex items-center justify-between gap-4 py-4",
            "sm:px-6 sm:py-5",
            index !== 0
              ? "border-t border-[#202020] sm:border-l sm:border-t-0"
              : "",
          ].join(" ")}
        >
          <div>
            <p className="text-lg font-semibold tracking-tight text-[#F5F5F5] sm:text-xl">
              {stat.value}
            </p>

            <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-[#666]">
              {stat.label}
            </p>
          </div>

          <ArrowUpRight
            size={16}
            aria-hidden="true"
            className="text-[#444] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#FFC400]"
          />
        </div>
      ))}
    </div>
  );
}