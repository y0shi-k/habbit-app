-- Row-Level Security Policies for VibeCoding Habit Tracker

-- Enable RLS on all tables
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE checkins ENABLE ROW LEVEL SECURITY;

-- Goals: Users can only access their own
CREATE POLICY "Users can view own goals"
  ON goals FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own goals"
  ON goals FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own goals"
  ON goals FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own goals"
  ON goals FOR DELETE
  USING (auth.uid() = user_id);

-- Plans: Access via goal ownership
CREATE POLICY "Users can view own plans"
  ON plans FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM goals WHERE goals.id = plans.goal_id AND goals.user_id = auth.uid()
  ));

CREATE POLICY "Users can insert own plans"
  ON plans FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM goals WHERE goals.id = plans.goal_id AND goals.user_id = auth.uid()
  ));

CREATE POLICY "Users can update own plans"
  ON plans FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM goals WHERE goals.id = plans.goal_id AND goals.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete own plans"
  ON plans FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM goals WHERE goals.id = plans.goal_id AND goals.user_id = auth.uid()
  ));

-- Milestones: Access via goal ownership
CREATE POLICY "Users can view own milestones"
  ON milestones FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM goals WHERE goals.id = milestones.goal_id AND goals.user_id = auth.uid()
  ));

CREATE POLICY "Users can insert own milestones"
  ON milestones FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM goals WHERE goals.id = milestones.goal_id AND goals.user_id = auth.uid()
  ));

CREATE POLICY "Users can update own milestones"
  ON milestones FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM goals WHERE goals.id = milestones.goal_id AND goals.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete own milestones"
  ON milestones FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM goals WHERE goals.id = milestones.goal_id AND goals.user_id = auth.uid()
  ));

-- Tasks: Access via goal ownership
CREATE POLICY "Users can view own tasks"
  ON tasks FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM goals WHERE goals.id = tasks.goal_id AND goals.user_id = auth.uid()
  ));

CREATE POLICY "Users can insert own tasks"
  ON tasks FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM goals WHERE goals.id = tasks.goal_id AND goals.user_id = auth.uid()
  ));

CREATE POLICY "Users can update own tasks"
  ON tasks FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM goals WHERE goals.id = tasks.goal_id AND goals.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete own tasks"
  ON tasks FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM goals WHERE goals.id = tasks.goal_id AND goals.user_id = auth.uid()
  ));

-- Checkins: Users can only access their own
CREATE POLICY "Users can view own checkins"
  ON checkins FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own checkins"
  ON checkins FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own checkins"
  ON checkins FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own checkins"
  ON checkins FOR DELETE
  USING (auth.uid() = user_id);
