import { HttpParams } from '@angular/common/http';
import { FilterScope } from '../models/filter.model';

/** Build the standard `date/from/to` query params from a FilterScope. */
export function scopeToParams(scope: FilterScope): HttpParams {
  let params = new HttpParams().set('date', scope.date);
  if (scope.from) {
    params = params.set('from', scope.from);
  }
  if (scope.to) {
    params = params.set('to', scope.to);
  }
  return params;
}
