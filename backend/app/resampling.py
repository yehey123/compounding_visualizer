"""Result resampling module for converting daily to monthly intervals."""

from typing import Any
import pandas as pd


class ResultResampler:
    def resample_to_monthly(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Resamples daily data to monthly.
        The results are expressed in nominal terms in 'account_value'
        and real terms in 'purchasing_power' columns.
        """
        df_copy = df.copy()
        df_copy["date"] = pd.to_datetime(df_copy["date"])
        df_indexed = df_copy.set_index("date")
        monthly = df_indexed.resample("ME").last().reset_index()
        
        return monthly
