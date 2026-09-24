// The trigger and action vocabularies app.run_automation actually implements (migration 0018).
// Shared so the admin form and the save action cannot drift from each other, or from the executor.
export const TRIGGERS = ['lead_created', 'lead_assigned', 'repeat_enquiry', 'tag_applied', 'lead_closed', 'call_outcome', 'task_created', 'task_due', 'task_completed', 'deal_stage_changed', 'deal_closed', 'payment_requested', 'payment_received', 'payment_partial', 'payment_failed', 'payment_due', 'demo_completed', 'checkout_started', 'checkout_abandoned', 'conversation_started'] as const
export const ACTION_TYPES = ['send_whatsapp', 'send_email', 'create_task', 'add_tag', 'add_to_list', 'assign', 'change_owner', 'webhook', 'notify_user'] as const
