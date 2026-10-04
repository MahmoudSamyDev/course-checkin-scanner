import { useEffect } from "react";
import { useGetProfileQuery } from "@/api/Features/profileApis";
import { setProfile, selectProfile } from "@/redux/Slices/Profile/profileSlice";
import type { Error_TP } from "@/utils/Types/generalUsage";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";

function useGetProfile() {
  const dispatch = useAppDispatch();
  const profile = useAppSelector(selectProfile);

  const { data, isSuccess, isLoading, isFetching, isError, error } = useGetProfileQuery();

  useEffect(() => {
    if (isSuccess && data) {
      dispatch(setProfile(data));
    }
    if (isError) {
      console.error("Error fetching profile:", error);
    }
  }, [data, isSuccess, isError, dispatch, error]);

  return {
    profile,
    isLoading,
    isFetching,
    isError,
    error: error as Error_TP,
  };
}

export default useGetProfile;
