package com.calculatupresupuesto.app;

import android.os.Bundle;

/** Interfaz aislada con datos y servicios ficticios; solo existe en depuración. */
public class PruebaInterfazSuscripcionActivity extends MainActivity {
    @Override public void onCreate(Bundle estado) {
        super.onCreate(estado);
        String modo = getIntent().getStringExtra("modo");
        String pagina = "manual".equals(modo) ? "acceso-manual.html#/configuracion" : "aplicacion-suscripcion.html";
        getBridge().getWebView().loadUrl("https://localhost/ch-interfaz/" + pagina);
    }
}
