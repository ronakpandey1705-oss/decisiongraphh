-- ============================================
-- DECISIONGRAPH DATABASE
-- ============================================

-- ============================================
-- 1. DECISIONS
-- ============================================

create table public.decisions (
    id uuid primary key default gen_random_uuid(),

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    title text not null,
    description text,

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);


-- ============================================
-- 2. OPTIONS
-- ============================================

create table public.options (
    id uuid primary key default gen_random_uuid(),

    decision_id uuid not null
        references public.decisions(id)
        on delete cascade,

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    name text not null,
    description text,

    created_at timestamptz not null default now()
);


-- ============================================
-- 3. CRITERIA
-- ============================================

create table public.criteria (
    id uuid primary key default gen_random_uuid(),

    decision_id uuid not null
        references public.decisions(id)
        on delete cascade,

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    name text not null,

    weight numeric(5,4) not null
        check (weight >= 0 and weight <= 1),

    description text,

    created_at timestamptz not null default now()
);


-- ============================================
-- 4. SCORES
-- ============================================

create table public.scores (
    id uuid primary key default gen_random_uuid(),

    option_id uuid not null
        references public.options(id)
        on delete cascade,

    criterion_id uuid not null
        references public.criteria(id)
        on delete cascade,

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    score numeric(5,2) not null
        check (score >= 0 and score <= 10),

    created_at timestamptz not null default now(),

    unique(option_id, criterion_id)
);


-- ============================================
-- 5. SCENARIOS
-- ============================================

create table public.scenarios (
    id uuid primary key default gen_random_uuid(),

    decision_id uuid not null
        references public.decisions(id)
        on delete cascade,

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    name text not null,
    description text,

    created_at timestamptz not null default now()
);


-- ============================================
-- 6. SCENARIO WEIGHTS
-- ============================================

create table public.scenario_weights (
    id uuid primary key default gen_random_uuid(),

    scenario_id uuid not null
        references public.scenarios(id)
        on delete cascade,

    criterion_id uuid not null
        references public.criteria(id)
        on delete cascade,

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    weight numeric(5,4) not null
        check (weight >= 0 and weight <= 1),

    unique(scenario_id, criterion_id)
);


-- ============================================
-- 7. DECISION HISTORY
-- ============================================

create table public.decision_history (
    id uuid primary key default gen_random_uuid(),

    decision_id uuid not null
        references public.decisions(id)
        on delete cascade,

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    action text not null,
    old_value jsonb,
    new_value jsonb,

    created_at timestamptz not null default now()
);


-- ============================================
-- INDEXES
-- ============================================

create index decisions_user_id_idx
on public.decisions(user_id);

create index options_decision_id_idx
on public.options(decision_id);

create index options_user_id_idx
on public.options(user_id);

create index criteria_decision_id_idx
on public.criteria(decision_id);

create index criteria_user_id_idx
on public.criteria(user_id);

create index scores_option_id_idx
on public.scores(option_id);

create index scores_criterion_id_idx
on public.scores(criterion_id);

create index scores_user_id_idx
on public.scores(user_id);

create index scenarios_decision_id_idx
on public.scenarios(decision_id);

create index scenarios_user_id_idx
on public.scenarios(user_id);

create index scenario_weights_scenario_id_idx
on public.scenario_weights(scenario_id);

create index scenario_weights_criterion_id_idx
on public.scenario_weights(criterion_id);

create index decision_history_decision_id_idx
on public.decision_history(decision_id);


-- ============================================
-- ENABLE ROW LEVEL SECURITY
-- ============================================

alter table public.decisions enable row level security;
alter table public.options enable row level security;
alter table public.criteria enable row level security;
alter table public.scores enable row level security;
alter table public.scenarios enable row level security;
alter table public.scenario_weights enable row level security;
alter table public.decision_history enable row level security;


-- ============================================
-- DECISIONS POLICIES
-- ============================================

create policy "Users can view their own decisions"
on public.decisions
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own decisions"
on public.decisions
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own decisions"
on public.decisions
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own decisions"
on public.decisions
for delete
to authenticated
using ((select auth.uid()) = user_id);


-- ============================================
-- OPTIONS POLICIES
-- ============================================

create policy "Users can view their own options"
on public.options
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own options"
on public.options
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own options"
on public.options
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own options"
on public.options
for delete
to authenticated
using ((select auth.uid()) = user_id);


-- ============================================
-- CRITERIA POLICIES
-- ============================================

create policy "Users can view their own criteria"
on public.criteria
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own criteria"
on public.criteria
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own criteria"
on public.criteria
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own criteria"
on public.criteria
for delete
to authenticated
using ((select auth.uid()) = user_id);


-- ============================================
-- SCORES POLICIES
-- ============================================

create policy "Users can view their own scores"
on public.scores
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own scores"
on public.scores
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own scores"
on public.scores
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own scores"
on public.scores
for delete
to authenticated
using ((select auth.uid()) = user_id);


-- ============================================
-- SCENARIOS POLICIES
-- ============================================

create policy "Users can view their own scenarios"
on public.scenarios
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own scenarios"
on public.scenarios
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own scenarios"
on public.scenarios
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own scenarios"
on public.scenarios
for delete
to authenticated
using ((select auth.uid()) = user_id);


-- ============================================
-- SCENARIO WEIGHTS POLICIES
-- ============================================

create policy "Users can view their own scenario weights"
on public.scenario_weights
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own scenario weights"
on public.scenario_weights
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own scenario weights"
on public.scenario_weights
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own scenario weights"
on public.scenario_weights
for delete
to authenticated
using ((select auth.uid()) = user_id);


-- ============================================
-- HISTORY POLICIES
-- ============================================

create policy "Users can view their own history"
on public.decision_history
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own history"
on public.decision_history
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own history"
on public.decision_history
for delete
to authenticated
using ((select auth.uid()) = user_id);