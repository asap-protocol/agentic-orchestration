import { PageFrame } from "@/components/page-frame"
import { Skeleton } from "@/components/ui/skeleton"

export default function MarketplaceLoading() {
  return (
    <PageFrame
      title="ASAP Agent Registry"
      description="Discover agents registered on the ASAP Protocol network"
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[220px] w-full rounded-lg" />
        ))}
      </div>
    </PageFrame>
  )
}
