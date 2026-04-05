import { cn } from "../lib/utils";

type AppLogoProps = {
  className?: string;
  imageClassName?: string;
  subtitle?: string;
  subtitleClassName?: string;
};

export function AppLogo({ className, imageClassName, subtitle, subtitleClassName }: AppLogoProps) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <img
        alt="RoadNet"
        className={cn("h-auto w-56 select-none drop-shadow-[0_0_36px_rgba(0,153,255,0.28)]", imageClassName)}
        draggable="false"
        src="/roadnet-logo.png"
      />
      {subtitle ? <p className={cn("text-sm text-white/65", subtitleClassName)}>{subtitle}</p> : null}
    </div>
  );
}
