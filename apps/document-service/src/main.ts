import { bootstrap } from "@constructhub/service-kit";
import { AppModule } from "./app.module";
import { DossierWorker } from "./dossier/dossier.worker";

void bootstrap(AppModule, "DOCUMENT_SERVICE_PORT", 3300).then((app) => app.get(DossierWorker).start());
