import { useEffect } from "react";
import { useUpdateProfileInfoMutation } from "@/api/Features/profileApis";
import { setProfile } from "@/redux/Slices/Profile/profileSlice";
import type { Error_TP } from "@/utils/Types/generalUsage";
import { useAppDispatch } from "@/redux/hooks";

function useUpdateProfileInfo() {
  const dispatch = useAppDispatch();
  const [updateProfileInfo, { data, isSuccess, isLoading, isError, error, reset }] =
    useUpdateProfileInfoMutation();

  useEffect(() => {
    if (isSuccess && data) {
      dispatch(setProfile(data));
    }
    if (isError) {
      console.error("Error updating profile info:", error);
    }
  }, [data, isSuccess, isError, dispatch, error]);

  return {
    updateProfileInfo,
    isSuccess,
    isLoading,
    isError,
    error: error as Error_TP,
    reset,
  };
}

export default useUpdateProfileInfo;
