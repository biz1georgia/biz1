import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("NotFound");

  return (
    <section className="flex flex-1 flex-col items-center justify-center bg-background px-4 py-24 text-center">
      <p className="font-mono text-sm font-semibold uppercase tracking-widest text-muted-foreground">
        {t("code")}
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        {t("title")}
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground sm:text-base">
        {t("description")}
      </p>
      <div className="mt-8">
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          {t("backHome")}
        </Link>
      </div>
    </section>
  );
}
