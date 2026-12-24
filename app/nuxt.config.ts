// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
	modules: ["@nuxt/eslint", "@nuxt/ui", "nuxt-monaco-editor"],

	// O conteúdo depende de tokens que só existem na memória do navegador.
	ssr: false,

	devtools: {
		enabled: false,
	},

	devServer: {
		port: 3001,
	},

	css: ["~/assets/css/main.css"],

	ui: {
		eslint: {
			rules: {
				"no-unknown-classes": "error",
				"no-conflicting-classes": "error",
				"no-palette-colors": "error",
			},
		},
	},

	runtimeConfig: {
		public: {
			apiBase: "",
		},
	},

	compatibilityDate: "2026-06-30",

	eslint: {
		config: {
			stylistic: false,
		},
	},
});
