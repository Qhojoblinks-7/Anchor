import { type ApiRequest, type ApiResponse, handleCronPush } from '../_lib/pushCore.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleCronPush(req, res);
}
