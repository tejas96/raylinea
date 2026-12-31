import { PROGRAM_FILES } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { baseError, errorEnvelope } from '../error';
import { paperFileAnswers, paperParamsSchema } from './paper';

const c = initContract();

/*
 * A design as files for other programs: its 3D and its steel, in metres, and what PVsyst reads. The server makes them of
 * the design that the drawings paper is of, so they are what its sheets show; none of them says a rate.
 */
export const designProgramsContract = c.router({
  file: {
    method: 'GET',
    path: '/designs/:id/drawings/papers/:paperId/programs/:program',
    pathParams: paperParamsSchema.extend({ program: z.enum(PROGRAM_FILES) }),
    summary:
      'The design as a file for another program: made on first ask, then kept; not found where the design has nothing for it',
    responses: {
      ...paperFileAnswers,
      /** PVsyst: a number that no datasheet of the design has is not typed yet (`programNumbers`). */
      422: errorEnvelope(baseError('DOMAIN_RULE_VIOLATION')),
    },
  },
});
