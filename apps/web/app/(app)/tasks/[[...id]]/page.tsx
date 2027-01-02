import { notFound } from 'next/navigation';
import { TasksPage } from '../../../../features/tasks';

/** The list, and with an id the one to-do beside it. */
export default async function TaskListPage({ params }: { params: Promise<{ id?: string[] }> }) {
  const { id = [] } = await params;
  if (id.length > 1) notFound();
  return <TasksPage />;
}
