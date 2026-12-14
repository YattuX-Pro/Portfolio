import NavBar from "@/components/main/NavBar";
import MotionRoot from "@/components/MotionRoot";
import SiteFooter from "@/components/open-source/SiteFooter";

/* Coque de la rubrique Open Source : la même barre que l'accueil (elle sait
   qu'elle n'y est pas, voir `NavItem`), puis le contenu et un pied de page.
   Le conteneur est un cran plus large que l'accueil (7xl contre 6xl) : la
   documentation y loge trois colonnes, navigation, texte et sommaire. */
export default function OpenSourceLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionRoot>
      <NavBar />
      <main className="pt-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-10">
          {children}
          <SiteFooter />
        </div>
      </main>
    </MotionRoot>
  );
}
