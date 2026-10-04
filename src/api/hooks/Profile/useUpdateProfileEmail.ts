import { useUpdateProfileEmailMutation } from "@/api/Features/profileApis";
import type { Error_TP } from "@/utils/Types/generalUsage";

function useUpdateProfileEmail() {
  const [updateProfileEmail, { isSuccess, isLoading, isError, error, reset }] =
    useUpdateProfileEmailMutation();

  return {
    updateProfileEmail,
    isSuccess,
    isLoading,
    isError,
    error: error as Error_TP,
    reset,
  };
}

export default useUpdateProfileEmail;
