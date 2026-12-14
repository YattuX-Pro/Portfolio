import Link from "next/link";
import WaveRule from "@/components/WaveRule";

/* Pied de page des pages hors accueil : la houle et les mentions, comme au
   bas de l'accueil, sans la section Contact (un lien y ramène). */
export default function SiteFooter() {
  return (
    <footer className="pb-10 pt-20">
      <WaveRule />
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <p className="meta">© {new Date().getFullYear()} Aboubacar Tidiane Yattara</p>
        <Link href="/#footer" className="meta hover:text-brand transition-colors duration-200">
          Me contacter
        </Link>
      </div>
    </footer>
  );
}
