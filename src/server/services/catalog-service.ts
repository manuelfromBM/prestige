import type { CatalogRepository } from "../repositories/types";

export function createCatalogService({ catalog }: { catalog: CatalogRepository }) {
  return {
    async getCatalog() {
      const [barbers, services] = await Promise.all([catalog.listBarbers(), catalog.listServices()]);
      return {
        barbers: barbers.map(({ id, name, role, imageUrl }) => ({ id, name, role, imageUrl })),
        // Solo lo que se puede reservar: con tipos visibles, o con precio y duración propios
        services: services.filter(
          (s) => s.variants.length > 0 || (s.price !== null && s.durationMin !== null),
        ),
      };
    },
  };
}

export type CatalogService = ReturnType<typeof createCatalogService>;
export type Catalog = Awaited<ReturnType<CatalogService["getCatalog"]>>;
