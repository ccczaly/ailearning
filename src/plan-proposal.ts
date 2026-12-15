import { shallowRef } from 'vue';
import type { Preferences } from './learning-plan';

// In-memory handoff only: a proposal is never an activated plan.
export type PlanProposal = { conversationId: number; preferences: Preferences; adjustsSavedPlan: boolean };
export const pendingPlanProposal = shallowRef<PlanProposal & { userId: number } | null>(null);
