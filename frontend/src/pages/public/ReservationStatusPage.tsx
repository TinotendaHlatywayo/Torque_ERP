import { cmsText, useCmsText } from '@/lib/cmsText'
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useParams } from "react-router-dom"
import { ErrorState, LoadingState } from "@/components/feedback/StateComponents"
import { usePageMeta } from "@/hooks/usePageMeta"
import { PublicShell } from "@/components/layout/PublicShell"
import { Button } from "@/components/ui/button"
import { apiErrorMessage } from "@/lib/apiErrors"
import { cancelReservation, getReservationStatus } from "@/lib/publicApi"

function formatDate(value: string | null) {
  if (!value) {
    return cmsText("reservation_not_available", "Not available")
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? cmsText("reservation_not_available", "Not available") : date.toLocaleString()
}

function formatStatus(value: string) {
  return value.replace(/_/g, " ")
}

export default function ReservationStatusPage() {
  useCmsText()
  const { token = "" } = useParams()
  const queryClient = useQueryClient()
  usePageMeta(
    cmsText("reservation_meta_title", "Reservation Status | Taziva Motor Spares"),
    cmsText("reservation_meta_description", "Check the latest status of your Taziva Motor Spares stock reservation."),
  )

  const statusQuery = useQuery({
    queryKey: ["public", "reservation", "status", token],
    queryFn: () => getReservationStatus(token),
    enabled: Boolean(token),
    refetchInterval: (query) => query.state.data?.reservation.status === "awaiting_payment" ? 10_000 : false,
  })

  const cancelMutation = useMutation({
    mutationFn: () => cancelReservation(token),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["public", "reservation", "status", token] })
    },
  })

  const reservation = statusQuery.data?.reservation

  return (
    <PublicShell>
      <div className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-6 lg:px-8 lg:py-14">
        <header className="mt-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-green-deep">{cmsText("reservation_status", "Reservation status")}</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-brand-ink sm:text-4xl">{cmsText("reservation_your_reservation", "Your reservation")}</h1>
          <p className="mt-2 text-sm leading-relaxed text-brand-ink/80 sm:text-base">
            {cmsText("reservation_keep_this_page_open_to_see_payment_updates_no_customer_details_are_shown_here", "Keep this page open to see payment updates. No customer details are shown here.")}
          </p>
        </header>

        {statusQuery.isPending && <LoadingState text={cmsText("reservation_loading_your_reservation", "Loading your reservation...")} />}

        {statusQuery.isError && (
          <div className="mt-8">
            <ErrorState
              title={cmsText("reservation_not_found", "Reservation not found")}
              description={apiErrorMessage(statusQuery.error, cmsText("reservation_check_your_reservation_link_and_try_again", "Check your reservation link and try again."))}
              retry={() => void statusQuery.refetch()}
            />
          </div>
        )}

        {reservation && (
          <>
            <section className="mt-8 rounded-xl border border-brand-ink/10 bg-white p-5 shadow-sm sm:p-8" aria-live="polite">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-ink/70">{cmsText("reservation_reservation_number", "Reservation number")}</p>
                  <p className="mt-1 text-xl font-extrabold text-brand-ink">{reservation.number}</p>
                </div>
                <span className="rounded-full bg-brand-green/10 px-4 py-2 text-sm font-bold capitalize text-brand-green-deep">
                  {formatStatus(reservation.status)}
                </span>
              </div>

              <dl className="mt-7 grid gap-5 border-t border-brand-ink/10 pt-6 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.14em] text-brand-ink/70">{cmsText("reservation_product", "Product")}</dt>
                  <dd className="mt-1 text-sm font-semibold text-brand-ink">{reservation.product_name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.14em] text-brand-ink/70">{cmsText("product_quantity", "Quantity")}</dt>
                  <dd className="mt-1 text-sm font-semibold text-brand-ink">{reservation.quantity}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.14em] text-brand-ink/70">{cmsText("reservation_amount", "Amount")}</dt>
                  <dd className="mt-1 text-lg font-extrabold text-brand-ink">{reservation.amount} {reservation.currency_code}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.14em] text-brand-ink/70">{cmsText("reservation_payment_status", "Payment status")}</dt>
                  <dd className="mt-1 text-sm font-semibold capitalize text-brand-ink">
                    {reservation.payment_status ? formatStatus(reservation.payment_status) : cmsText("reservation_not_started", "Not started")}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-bold uppercase tracking-[0.14em] text-brand-ink/70">{cmsText("reservation_hold_expires", "Hold expires")}</dt>
                  <dd className="mt-1 text-sm font-semibold text-brand-ink">{formatDate(reservation.expires_at)}</dd>
                </div>
              </dl>

              {reservation.status === "awaiting_payment" && (
                <p role="status" className="mt-6 rounded-lg bg-brand-surface p-4 text-sm text-brand-ink/80">
                  {cmsText("reservation_we_are_checking_for_payment_updates_every_10_seconds_while_this_reservation_awaits_payment", "We are checking for payment updates every 10 seconds while this reservation awaits payment.")}
                </p>
              )}

              {cancelMutation.isSuccess && cancelMutation.data && (
                <p role="status" className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-800">
                  {cancelMutation.data.notice}
                </p>
              )}

              {cancelMutation.isError && (
                <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
                  {apiErrorMessage(cancelMutation.error, cmsText("reservation_the_reservation_could_not_be_cancelled", "The reservation could not be cancelled."))}
                </p>
              )}

              {reservation.can_cancel && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={cancelMutation.isPending}
                  onClick={() => cancelMutation.mutate()}
                  className="mt-6 min-h-11 border-brand-green/30 text-brand-green-deep hover:bg-brand-green/10 focus-visible:ring-brand-green"
                >
                  {cancelMutation.isPending ? cmsText("reservation_cancelling", "Cancelling...") : cmsText("reservation_cancel_reservation", "Cancel reservation")}
                </Button>
              )}
            </section>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/shop" className="inline-flex min-h-11 items-center rounded-lg bg-brand-ink px-5 text-sm font-bold text-white hover:bg-brand-ink/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2">
                {cmsText("reservation_continue_shopping", "Continue shopping")}
              </Link>
              <Link to="/" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-bold text-brand-ink hover:text-brand-green-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2">
                {cmsText("reservation_back_to_home", "Back to home")}
              </Link>
            </div>
          </>
        )}
      </div>
    </PublicShell>
  )
}
