import {useEffect, useState, useDeferredValue} from "react";
import {zxcvbnAsync, zxcvbnOptions, ZxcvbnResult} from "@zxcvbn-ts/core";
import {matcherPwnedFactory} from "@zxcvbn-ts/matcher-pwned";

const matcherPwned = matcherPwnedFactory(fetch, zxcvbnOptions);
zxcvbnOptions.addMatcher('pwned', matcherPwned);

const loadOptions = async () => {
    const zxcvbnCommonPackage = await import(
        "@zxcvbn-ts/language-common");
    const zxcvbnEnPackage = await import(
        "@zxcvbn-ts/language-en");

    return {
        dictionary: {
            ...zxcvbnCommonPackage.dictionary,
            ...zxcvbnEnPackage.dictionary,
        },
        graphs: zxcvbnCommonPackage.adjacencyGraphs,
        useLevenshteinDistance: true,
        translations: zxcvbnEnPackage.translations
    };
}

export const usePasswordStrength = (password: string) => {
    const [result, setResult] = useState<ZxcvbnResult | undefined>(undefined);
    const [optionsLoaded, setOptionsLoaded] = useState(false);
    const deferredPassword = useDeferredValue(password);

    useEffect(() => {
        if (!optionsLoaded) {
            loadOptions().then((options) => {
                zxcvbnOptions.setOptions(options);
                setOptionsLoaded(true);
            });
        } else if (deferredPassword !== undefined) {
            zxcvbnAsync(deferredPassword).then(setResult);
        }
    }, [deferredPassword, optionsLoaded]);

    return result;
}
