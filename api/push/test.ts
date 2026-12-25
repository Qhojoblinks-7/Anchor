import { type ApiRequest, type ApiResponse, handleTestPush } from '../_lib/pushCore.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleTestPush(req, res);
}
