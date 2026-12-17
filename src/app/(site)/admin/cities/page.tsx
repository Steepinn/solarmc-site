import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ContentCard, PageShell } from "@/components/page-shell";
import { CityAdminForm } from "@/components/city-admin-form";
import { getEnrichedSession } from "@/lib/auth";
import { deleteCity, getCities, updateCity } from "@/lib/cities-db";

async function save(form: FormData) {
  "use server";
  if (!(await getEnrichedSession())?.isAdmin) notFound();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const law = String(form.get("law") ?? "").trim();
  if (name && description) await updateCity(id, { name, description, law });
  revalidatePath("/cities");
  revalidatePath("/cities/[slug]", "page");
  revalidatePath("/admin/cities");
}

async function remove(form: FormData) {
  "use server";
  if (!(await getEnrichedSession())?.isAdmin) notFound();
  await deleteCity(String(form.get("id") ?? ""));
  revalidatePath("/cities");
  revalidatePath("/cities/[slug]", "page");
  revalidatePath("/admin/cities");
}

export default async function AdminCitiesPage() {
  if (!(await getEnrichedSession())?.isAdmin) notFound();
  const cities = await getCities();
  return (
    <PageShell title="Управление городами">
      <ContentCard className="mb-4"><CityAdminForm /></ContentCard>
      {cities.map((city) => (
        <ContentCard key={city.id} className="mb-4">
          <form action={save} className="grid gap-3">
            <input type="hidden" name="id" value={city.id} />
            <label>Название<input className="input-field block w-full" name="name" defaultValue={city.name} required /></label>
            <label>Описание<textarea className="input-field block w-full" name="description" defaultValue={city.description} required /></label>
            <label>Законы<textarea className="input-field block w-full" name="law" defaultValue={city.law} /></label>
            <button className="btn-primary">Сохранить</button>
          </form>
          <details className="mt-4">
            <summary className="cursor-pointer text-red-400">Удалить город</summary>
            <form action={remove} className="mt-2">
              <input type="hidden" name="id" value={city.id} />
              <button className="btn-secondary text-red-400">Подтвердить удаление</button>
            </form>
          </details>
        </ContentCard>
      ))}
    </PageShell>
  );
}
