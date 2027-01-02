import { useEffect } from 'react';
import { Pagination } from './Pagination';
import { lastPage, pageBack } from './Pagination.logic';
import type { Pager } from './Pagination.types';

/**
 * The pages under a list. A list that fits on one page has none to name. It also asks for a page itself,
 * when the last page's last row is gone.
 */
export function PagerFoot({
  pager,
  className,
}: {
  readonly pager: Pager | undefined;
  readonly className?: string;
}) {
  const back = pageBack(pager);
  const onPage = pager?.onPage;
  useEffect(() => {
    if (back !== null) onPage?.(back);
  }, [back, onPage]);
  return pager === undefined || (lastPage(pager) === 1 && pager.page === 1) ? null : (
    <Pagination pager={pager} className={className} />
  );
}
