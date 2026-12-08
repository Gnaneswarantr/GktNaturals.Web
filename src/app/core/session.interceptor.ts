import { HttpInterceptorFn } from '@angular/common/http';

export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api')) return next(request);

  const token = localStorage.getItem('gkt_token');
  const cartKey = localStorage.getItem('gkt_cart_key');

  let headers = request.headers;
  if (token) headers = headers.set('Authorization', `Bearer ${token}`);
  if (cartKey) headers = headers.set('X-Cart-Key', cartKey);

  return next(request.clone({ headers }));
};
