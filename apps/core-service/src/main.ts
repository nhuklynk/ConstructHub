import { bootstrap } from "@constructhub/service-kit";
import { AppModule } from "./app.module";

void bootstrap(AppModule, "CORE_SERVICE_PORT", 3200);
