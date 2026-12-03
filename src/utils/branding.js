import { isWeb, usesMobileUi } from "./platform";
import enziMoviesIcon from "../../android/app/src/main/res/drawable-nodpi/enzi_movies.png";

export const appName = usesMobileUi ? "Enzi Movies" : "Streambert";
export const appIcon = isWeb ? "/enzi-movies.png" : usesMobileUi ? enziMoviesIcon : "./logo.svg";
