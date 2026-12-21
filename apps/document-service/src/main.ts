import { bootstrap } from "@constructhub/service-kit";
import { AppModule } from "./app.module";

void bootstrap(AppModule, "DOCUMENT_SERVICE_PORT", 3300);
