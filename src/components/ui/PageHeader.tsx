import AnimatedText from "@/components/animations/AnimatedText";
import { Cloud, SkyColors, StarField, SunAndMoon } from "@/components/hero/Sky";
import PageCharacter from "@/components/hero/PageCharacter";
import s from "@/components/hero/Sky.module.css";

/** The top of every page but home: the same sky, with Galih behind the clouds, busy with something that fits the page, or a tower of clouds on a project page */
export default function PageHeader({ title, pose, children }: { title: string; pose?: "about" | "works" | "contact" | "lost"; children?: React.ReactNode }) {
  return (
    <header className={`${s.time} ${s.header} ${pose ? "" : s.tower} relative overflow-hidden text-ink`}>
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <SkyColors />
        <StarField />
        <SunAndMoon />
        <Cloud art="far1" className={`${s.drift} max-lg:!hidden left-[38%] top-[13%] w-[7.5rem]`} />
        {pose && <Cloud art="far5" className={`${s.drift} left-[78%] lg:left-[90%] top-[8%] lg:top-[24%] w-[5rem] lg:w-[8rem]`} style={{ animationDelay: "-9s" }} />}
        {pose ? (
          <PageCharacter act={pose} className="bottom-4 lg:bottom-[calc(max(100vw,1080px)*.037)] max-lg:left-1/2 max-lg:-translate-x-1/2 lg:right-[1%] w-[23rem] lg:w-[33rem]" />
        ) : <Cloud art="pile" className={s.pile} />}
        <div className={s.bank}><Cloud art="low" className="!relative" /></div>
      </div>
      <div className={`relative max-w-7xl mx-auto px-6 md:px-12 pt-20 md:pt-36 ${pose ? "pb-[19rem] lg:pb-52 lg:min-h-[32rem]" : "pb-60 md:pb-[calc(max(100vw,1080px)*.117+3.5rem)] md:min-h-[34rem]"}`}>
        <div className={pose ? "max-w-[40rem] lg:max-w-[33rem] xl:max-w-[40rem]" : "max-w-[52rem]"}>
          <AnimatedText as="h1" once text={title} className="font-display font-extrabold text-[clamp(2.4rem,5.6vw,4.5rem)] leading-[1.02] text-balance" />
          {children && <div className="font-body text-base md:text-lg leading-relaxed mt-5 space-y-3 text-pretty">{children}</div>}
        </div>
      </div>
    </header>
  );
}
