/** A company's address as its papers print it: the street lines, then the city with its postal code. */
export function companyAddress(
  company: Readonly<Record<'address' | 'city' | 'postalCode', string | null>>,
  between: string,
): string {
  const place = [company.city, company.postalCode].filter((part) => part !== null).join(' ');
  return [company.address, place].filter((part) => part !== null && part !== '').join(between);
}
