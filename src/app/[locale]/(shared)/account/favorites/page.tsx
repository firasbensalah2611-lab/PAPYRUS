import { Grid } from "@/components/product";
import { ButtonLink, Empty } from "@/components/ui";
import { getStudent } from "@/lib/auth";
import { getProducts } from "@/lib/data";
import { lang, type Params } from "@/lib/page";
import { userClient } from "@/lib/supabase/server";
export default async function Favorites({ params }: Params) {
  const { l, t } = await lang(params), { data } = await (await userClient()).from("favorites").select("product_id").eq("user_id", (await getStudent())!.user_id).limit(100);
  const items = data?.length ? (await getProducts({ ids: data.map((x) => x.product_id), limit: 100 })).items : [];
  return <><h1 className="mb-6 text-4xl">{t("account.favorites")}</h1>{items.length ? <Grid items={items} l={l} student /> : <Empty student title={t("account.noFavorites")} sub={t("account.noFavoritesSub")}><ButtonLink href={`/${l}/student/materials`}>{t("nav.materials")}</ButtonLink></Empty>}</>;
}
