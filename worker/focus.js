export function rankTasks(tasks, today) {
  const bucket = task => !task.date ? 3 : task.date < today ? 0 : task.date === today ? 1 : 2;
  return tasks.filter(task => task && !task.done && typeof task.title === 'string')
    .sort((a, b) => bucket(a) - bucket(b)
      || String(a.date || '').localeCompare(String(b.date || ''))
      || (Number(a.priority) || 4) - (Number(b.priority) || 4)
      || (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0));
}

export function normalizeState(raw) {
  const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const focus = value.focus && typeof value.focus === 'object' && !Array.isArray(value.focus) ? value.focus : {};
  const session = focus.session && typeof focus.session === 'object'
    && typeof focus.session.taskId === 'string'
    && ['running', 'paused', 'finished'].includes(focus.session.status)
    ? focus.session : null;
  return {
    tasks: Array.isArray(value.tasks) ? value.tasks.filter(task => task && typeof task.title === 'string') : [],
    projects: Array.isArray(value.projects) ? value.projects.filter(project => project && typeof project.name === 'string') : [],
    groups: Array.isArray(value.groups) ? value.groups.filter(group => group && typeof group.name === 'string') : [],
    focus: { selectedTaskId: typeof focus.selectedTaskId === 'string' ? focus.selectedTaskId : null, session },
  };
}

export function pickFocusTask(tasks, selectedTaskId, today, sessionTaskId = null) {
  const ranked = rankTasks(tasks, today);
  return ranked.find(task => task.id === sessionTaskId)
    || ranked.find(task => task.id === selectedTaskId)
    || ranked[0] || null;
}

export function selectFocusState(focus, taskId) {
  if (focus.selectedTaskId === taskId) return focus;
  return { selectedTaskId: taskId, session: null };
}

export function persistFocus(storage, key, focus) {
  storage.setItem(key, JSON.stringify(focus));
}

export function startSession(taskId, now, durationMs) {
  return {
    taskId,
    status: 'running',
    startedAt: now,
    elapsedMs: 0,
    durationMs: Number.isFinite(durationMs) && durationMs > 0 ? durationMs : null,
  };
}

export function elapsedMs(session, now) {
  if (!session) return 0;
  const saved = Math.max(0, Number(session.elapsedMs) || 0);
  if (session.status !== 'running') return saved;
  return saved + Math.max(0, now - (Number(session.startedAt) || now));
}

export function pauseSession(session, now) {
  if (!session || session.status !== 'running') return session;
  return { ...session, status: 'paused', startedAt: null, elapsedMs: elapsedMs(session, now) };
}

export function resumeSession(session, now) {
  if (!session || session.status !== 'paused') return session;
  return { ...session, status: 'running', startedAt: now };
}

export function finishSession(session, now) {
  if (!session) return null;
  return { ...session, status: 'finished', startedAt: null, elapsedMs: elapsedMs(session, now), endedAt: now };
}

export function settleSession(session, now) {
  if (!session || session.status !== 'running' || !session.durationMs) return session;
  if (elapsedMs(session, now) < session.durationMs) return session;
  return { ...session, status: 'finished', startedAt: null, elapsedMs: session.durationMs, endedAt: now };
}
