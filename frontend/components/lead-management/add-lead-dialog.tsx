'use client'

import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, GitMerge, Sparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PriorityBadge, StatusBadge } from '@/components/leads/lead-badges'
import { findDuplicateLeads, type DuplicateMatch } from '@/lib/lead-duplicates'
import {
  leadSources,
  locations,
  organizationTypes,
  products,
  type LeadSource,
  type ManagedLead,
  type OrganizationType,
} from '@/lib/lead-management-data'
import { controlClass, Field, Select } from './form-controls'

export interface NewLeadInput {
  name: string
  title: string
  organization: string
  email: string
  phone: string
  organizationType: OrganizationType
  productInterest: string
  location: string
  source: LeadSource
}

type Errors = Partial<Record<keyof NewLeadInput, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^[+()\d\s.-]{7,20}$/

function validate(values: Record<string, string>): Errors {
  const errors: Errors = {}
  if (!values.name?.trim()) errors.name = 'Contact name is required.'
  if (!values.organization?.trim()) errors.organization = 'Organization name is required.'
  if (!values.email?.trim()) errors.email = 'Email is required.'
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address.'
  if (!values.phone?.trim()) errors.phone = 'Phone is required.'
  else if (!PHONE_PATTERN.test(values.phone.trim())) errors.phone = 'Enter a valid phone number.'
  if (!values.organizationType) errors.organizationType = 'Select an organization type.'
  if (!values.productInterest) errors.productInterest = 'Select a product.'
  if (!values.location) errors.location = 'Select a location.'
  if (!values.source) errors.source = 'Select a lead source.'
  return errors
}

export function AddLeadDialog({
  open,
  onOpenChange,
  onSubmit,
  existingLeads = [],
  onMergeDuplicate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (lead: NewLeadInput) => void
  existingLeads?: ManagedLead[]
  onMergeDuplicate?: (existingLead: ManagedLead, incoming: NewLeadInput) => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [pendingLead, setPendingLead] = useState<NewLeadInput | null>(null)
  const [duplicateMatches, setDuplicateMatches] = useState<DuplicateMatch[]>([])
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const resetDuplicateState = () => {
    setPendingLead(null)
    setDuplicateMatches([])
    setSelectedMatchId(null)
  }

  const handleClose = () => {
    formRef.current?.reset()
    setErrors({})
    resetDuplicateState()
    onOpenChange(false)
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    const nextErrors = validate(values)
    setErrors(nextErrors)
    const firstInvalid = Object.keys(nextErrors)[0]
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    const candidate: NewLeadInput = {
      name: values.name.trim(),
      title: values.title?.trim() ?? '',
      organization: values.organization.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      organizationType: values.organizationType as OrganizationType,
      productInterest: values.productInterest,
      location: values.location,
      source: values.source as LeadSource,
    }

    if (existingLeads.length > 0) {
      const matches = findDuplicateLeads(candidate, existingLeads)
      if (matches.length > 0) {
        setPendingLead(candidate)
        setDuplicateMatches(matches)
        setSelectedMatchId(matches[0].lead.id)
        return
      }
    }

    onSubmit(candidate)
    handleClose()
  }

  const selectedMatch =
    duplicateMatches.find((m) => m.lead.id === selectedMatchId) ?? duplicateMatches[0] ?? null

  const handleMerge = () => {
    if (!pendingLead || !selectedMatch || !onMergeDuplicate) return
    onMergeDuplicate(selectedMatch.lead, pendingLead)
    handleClose()
  }

  const handleCreateAnyway = () => {
    if (!pendingLead) return
    onSubmit(pendingLead)
    handleClose()
  }

  const invalid = (key: keyof NewLeadInput) =>
    errors[key] ? { 'aria-invalid': true, 'aria-describedby': `${key}-error` } : {}

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      aria-labelledby="add-lead-title"
      className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-sidebar/50 backdrop:backdrop-blur-[2px]"
    >
      <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex max-h-[90vh] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div>
            <h2 id="add-lead-title" className="text-lg font-semibold">
              {pendingLead ? 'Potential duplicate lead detected' : 'Add new lead'}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {pendingLead
                ? 'Review matching lead records before saving to prevent duplicate entries.'
                : 'PharmaLead AI will score and prioritize this lead automatically.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close add lead form"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {pendingLead && duplicateMatches.length > 0 && (
            <div className="flex flex-col gap-4" role="alert" aria-live="polite">
              <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-soft p-4">
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
                <div className="text-sm">
                  <p className="font-semibold text-foreground">
                    Found {duplicateMatches.length} matching existing lead
                    {duplicateMatches.length > 1 ? 's' : ''} for {pendingLead.name}
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    Merging keeps the original lead ID, highest AI score, most complete fields, and full activity history without losing submitted details.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {duplicateMatches.map((match) => {
                  const isSelected = selectedMatch?.lead.id === match.lead.id
                  return (
                    <label
                      key={match.lead.id}
                      className={
                        'flex cursor-pointer flex-col gap-2 rounded-xl border p-4 transition-colors ' +
                        (isSelected
                          ? 'border-primary bg-indigo-soft/40'
                          : 'border-border bg-background hover:bg-muted/40')
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="duplicateTarget"
                            checked={isSelected}
                            onChange={() => setSelectedMatchId(match.lead.id)}
                            className="accent-primary"
                          />
                          <span className="font-mono text-xs text-muted-foreground">
                            {match.lead.id}
                          </span>
                          <span className="font-semibold text-foreground">{match.lead.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-foreground">
                            Score {match.lead.aiScore}
                          </span>
                          <PriorityBadge priority={match.lead.priority} />
                          <StatusBadge status={match.lead.status} />
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {match.lead.title ? `${match.lead.title} · ` : ''}
                        <span className="font-medium text-foreground">{match.lead.organization}</span>
                        {' · '}
                        {match.lead.location}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Email: {match.lead.email || '—'} · Phone: {match.lead.phone || '—'} · Owner:{' '}
                        {match.lead.owner ?? 'Unassigned'}
                      </p>
                      <p className="text-xs font-medium text-warning">
                        Match reason: {match.reasons.join(' · ')}
                      </p>
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          <div className={pendingLead ? 'hidden' : ''}>
            <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <legend className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Contact
              </legend>
              <Field label="Contact name" htmlFor="name" error={errors.name}>
                <input id="name" name="name" autoComplete="name" placeholder="Dr. Jane Morales" className={controlClass} {...invalid('name')} />
              </Field>
              <Field label="Job title" htmlFor="title" optional>
                <input id="title" name="title" autoComplete="organization-title" placeholder="Director of Pharmacy" className={controlClass} />
              </Field>
              <Field label="Email" htmlFor="email" error={errors.email}>
                <input id="email" name="email" type="email" autoComplete="email" placeholder="jmorales@hospital.org" className={controlClass} {...invalid('email')} />
              </Field>
              <Field label="Phone" htmlFor="phone" error={errors.phone}>
                <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="(555) 555-0100" className={controlClass} {...invalid('phone')} />
              </Field>
            </fieldset>

            <fieldset className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <legend className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Organization & opportunity
              </legend>
              <Field label="Organization name" htmlFor="organization" error={errors.organization}>
                <input id="organization" name="organization" autoComplete="organization" placeholder="Summit Regional Medical Center" className={controlClass} {...invalid('organization')} />
              </Field>
              <Field label="Organization type" htmlFor="organizationType" error={errors.organizationType}>
                <Select id="organizationType" name="organizationType" defaultValue="" options={organizationTypes} placeholder="Select type" {...invalid('organizationType')} />
              </Field>
              <Field label="Product interest" htmlFor="productInterest" error={errors.productInterest}>
                <Select id="productInterest" name="productInterest" defaultValue="" options={products} placeholder="Select product" {...invalid('productInterest')} />
              </Field>
              <Field label="Location" htmlFor="location" error={errors.location}>
                <Select id="location" name="location" defaultValue="" options={locations.map((l) => l.label)} placeholder="Select city" {...invalid('location')} />
              </Field>
              <Field label="Lead source" htmlFor="source" error={errors.source}>
                <Select id="source" name="source" defaultValue="" options={leadSources} placeholder="Select source" {...invalid('source')} />
              </Field>
            </fieldset>

            <p className="mt-6 flex items-start gap-2 rounded-lg bg-indigo-soft px-3 py-2.5 text-sm text-accent-foreground">
              <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Territory is assigned from the location. The AI score and priority are calculated on submit.
            </p>
          </div>
        </div>

        <footer className="flex flex-wrap justify-end gap-2 border-t border-border px-6 py-4">
          {pendingLead ? (
            <>
              <Button type="button" variant="outline" onClick={resetDuplicateState}>
                Cancel / Edit
              </Button>
              <Button type="button" variant="outline" onClick={handleCreateAnyway}>
                Create Anyway
              </Button>
              {onMergeDuplicate && selectedMatch && (
                <Button type="button" onClick={handleMerge}>
                  <GitMerge aria-hidden="true" />
                  Merge with Existing Lead
                </Button>
              )}
            </>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit">Add lead</Button>
            </>
          )}
        </footer>
      </form>
    </dialog>
  )
}
