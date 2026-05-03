export type ApiSuccess<T> = {
  status: "success";
  message: string;
  data: T;
};

export type ApiErrorBody = {
  status: "error";
  message: string;
};
