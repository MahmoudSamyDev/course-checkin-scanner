export type Tab = {
  name: string;
  key: string;
  label?: string;
};

export type BackendIssue_TP = {
  path?: string[];
  message: string;
  code?: string;
};

export type Error_TP = {
  code?: number;
  success?: boolean;
  message?: string;
  error?: {
    name?: string;
    message?: string;
    issues?: BackendIssue_TP[];
  };
  timestamp?: string;
};

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  nextPage: boolean;
  prevPage: boolean;
}
